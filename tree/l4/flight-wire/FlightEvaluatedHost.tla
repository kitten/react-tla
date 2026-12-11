---- MODULE FlightEvaluatedHost ----
EXTENDS Naturals, Sequences

VARIABLES calls, row, piped, written, cursor, eof, demanded, model, dom
vars == <<calls, row, piped, written, cursor, eof, demanded, model, dom>>

Bytes == 141
NoValue == <<>>
ExpectedCalls == <<<<"outer", "🍐">>, <<"inner", "$🍐">>>>
ExpectedModel ==
  <<"section", "outer,inner,host", "fixed", <<<<"b", "a", "$🍐">>, <<"i", "b", "end">>>>>>
ExpectedDOM ==
  <<"section", <<"data-view", "fixed">>, <<<<"b", "$🍐">>, <<"i", "end">>>>>>

Init ==
  /\ calls = <<>> /\ row = NoValue /\ piped = FALSE
  /\ written = 0 /\ cursor = 0 /\ eof = FALSE
  /\ demanded = FALSE /\ model = NoValue /\ dom = NoValue

PrefixDollar(s) == CASE s = "🍐" -> "$🍐" [] s = "$🍐" -> "$$🍐"

Evaluate ==
  /\ Len(calls) < 2
  /\ calls' = IF calls = <<>> THEN <<<<"outer", "🍐">>>>
               ELSE Append(calls, <<"inner", PrefixDollar(calls[1][2])>>)
  /\ UNCHANGED <<row, piped, written, cursor, eof, demanded, model, dom>>

Publish ==
  /\ Len(calls) = 2 /\ row = NoValue
  /\ row' = <<"$", "section", "outer,inner,host", "fixed",
               <<<<"$", "b", "a", PrefixDollar(calls[2][2])>>, <<"$", "i", "b", "end">>>>>>
  /\ UNCHANGED <<calls, piped, written, cursor, eof, demanded, model, dom>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<calls, row, written, cursor, eof, demanded, model, dom>>

Write ==
  /\ piped /\ row # NoValue /\ written = 0
  /\ written' = Bytes
  /\ UNCHANGED <<calls, row, piped, cursor, eof, demanded, model, dom>>

Receive(n) ==
  /\ n \in (cursor + 1)..written /\ cursor' = n
  /\ UNCHANGED <<calls, row, piped, written, eof, demanded, model, dom>>

End ==
  /\ cursor = Bytes /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<calls, row, piped, written, cursor, demanded, model, dom>>

Demand ==
  /\ ~demanded /\ demanded' = TRUE
  /\ UNCHANGED <<calls, row, piped, written, cursor, eof, model, dom>>

Leaf(tuple) ==
  <<tuple[2], tuple[3], IF tuple[4] = "$$🍐" THEN "$🍐" ELSE tuple[4]>>

Decode ==
  /\ demanded /\ cursor = Bytes /\ model = NoValue
  /\ model' = <<row[2], row[3], row[4], <<Leaf(row[5][1]), Leaf(row[5][2])>>>>
  /\ UNCHANGED <<calls, row, piped, written, cursor, eof, demanded, dom>>

Visible(leaf) == <<leaf[1], leaf[3]>>
Commit ==
  /\ model # NoValue /\ dom = NoValue
  /\ dom' = <<model[1], <<"data-view", model[3]>>,
               <<Visible(model[4][1]), Visible(model[4][2])>>>>
  /\ UNCHANGED <<calls, row, piped, written, cursor, eof, demanded, model>>

Done == eof /\ dom # NoValue
Progress ==
  \/ Evaluate \/ Publish \/ Pipe \/ Write \/ \E n \in 1..Bytes: Receive(n)
  \/ End \/ Demand \/ Decode \/ Commit
Next == Progress \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars /\ WF_vars(Progress)

\* @ref LLP 0237#b1 @invariant INV-EVALHOSTOWNERS
Owners ==
  /\ calls = SubSeq(ExpectedCalls, 1, Len(calls))
  /\ row # NoValue =>
       /\ calls = ExpectedCalls
       /\ row = <<"$", "section", "outer,inner,host", "fixed",
                   <<<<"$", "b", "a", "$$🍐">>, <<"$", "i", "b", "end">>>>>>
  /\ 0 <= cursor /\ cursor <= written /\ written \in {0, Bytes}
  /\ written > 0 => piped /\ row # NoValue
  /\ eof => cursor = Bytes

\* @ref LLP 0237#b2 @invariant INV-EVALHOSTMODEL
Decoded ==
  model # NoValue => demanded /\ cursor = Bytes /\ model = ExpectedModel

\* @ref LLP 0237#b3 @invariant INV-EVALHOSTDOM
Observed ==
  dom # NoValue => model # NoValue /\ dom = ExpectedDOM

\* @ref LLP 0237#b4
Service == <>Done
====
