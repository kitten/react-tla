---- MODULE FlightObjectStream ----
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES profile, word, cursor, granted, owed, effects, pending, reads, eof
vars == <<profile, word, cursor, granted, owed, effects, pending, reads, eof>>

Control == profile = "control"
Items == IF Control THEN 1 ELSE 2
Owners == 1..(Items+1)
HandleRows == IF Control THEN <<"R", "root", "text", "C">>
              ELSE <<"R", "root", "head-view", "head", profile, "C">>
BlobRows == <<"part", "blob">>
SetOf(s) == {s[i] : i \in 1..Len(s)}
HandleCount == Cardinality(SetOf(word) \cap SetOf(HandleRows))
Seen == {word[i] : i \in 1..(cursor \div 2)}
Owner(row) == CASE row = "C" -> Items+1
                [] Control \/ row = "head" -> 1
                [] OTHER -> 2

Init ==
  /\ profile \in {"text", "view", "control"}
  /\ word = <<>> /\ cursor = 0 /\ granted = {} /\ owed = <<>> /\ effects = <<>>
  /\ pending = FALSE /\ reads = <<>> /\ eof = FALSE

Publish ==
  LET k == HandleCount IN
  /\ k < Len(HandleRows)
  /\ word' = IF HandleRows[k+1] = "head-view" THEN word \o <<"head-view", "head">>
             ELSE Append(word, HandleRows[k+1])
  /\ UNCHANGED <<profile, cursor, granted, owed, effects, pending, reads, eof>>

PublishBlob ==
  /\ ~Control /\ "head" \in SetOf(word) /\ "blob" \notin SetOf(word)
  /\ word' = word \o BlobRows
  /\ UNCHANGED <<profile, cursor, granted, owed, effects, pending, reads, eof>>

Dispatch(row) ==
  CASE row = "head" ->
    /\ owed' = <<1>> /\ UNCHANGED <<granted, effects>>
  [] row = "blob" ->
    /\ granted' = granted \cup {1}
    /\ effects' = effects \o owed /\ owed' = <<>>
  [] row \in {profile, "C"} \/ (Control /\ row = "text") ->
    LET i == Owner(row) IN
    /\ granted' = granted \cup {i}
    /\ IF owed = <<>>
       THEN /\ effects' = Append(effects, i) /\ UNCHANGED owed
       ELSE /\ owed' = Append(owed, i) /\ UNCHANGED effects
  [] OTHER -> UNCHANGED <<granted, owed, effects>>

Receive ==
  /\ cursor < 2 * Len(word)
  /\ cursor' = cursor + 1
  /\ IF cursor' % 2 = 0 THEN Dispatch(word[cursor' \div 2])
      ELSE UNCHANGED <<granted, owed, effects>>
  /\ UNCHANGED <<profile, word, pending, reads, eof>>

Demand ==
  /\ "root" \in Seen /\ ~pending /\ Len(reads) < Items+1
  /\ pending' = TRUE
  /\ UNCHANGED <<profile, word, cursor, granted, owed, effects, reads, eof>>

Read ==
  /\ pending /\ Len(reads) < Len(effects)
  /\ reads' = Append(reads, effects[Len(reads)+1])
  /\ pending' = FALSE
  /\ UNCHANGED <<profile, word, cursor, granted, owed, effects, eof>>

End ==
  /\ ~eof /\ cursor = 2 * Len(word)
  /\ "C" \in Seen /\ (Control \/ "blob" \in Seen)
  /\ eof' = TRUE
  /\ UNCHANGED <<profile, word, cursor, granted, owed, effects, pending, reads>>

Next == Publish \/ PublishBlob \/ Receive \/ Demand \/ Read \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

Before(s, a, b) ==
  \E i, j \in 1..Len(s) : i < j /\ s[i] = a /\ s[j] = b

\* @ref LLP 0163#b8 @invariant INV-OBJECT-STREAM-DELIVERY
Delivery ==
  /\ SetOf(word) \cap SetOf(HandleRows) = {HandleRows[i] : i \in 1..HandleCount}
  /\ \A i, j \in 1..HandleCount :
        i < j => Before(word, HandleRows[i], HandleRows[j])
  /\ Cardinality(SetOf(word)) = Len(word)
  /\ ("blob" \in SetOf(word) => Before(word, "head", "part") /\ Before(word, "part", "blob"))
  /\ (eof => cursor = 2 * Len(word) /\ "C" \in Seen /\ (Control \/ "blob" \in Seen))

\* @ref LLP 0163#b8 @invariant INV-OBJECT-STREAM-READY
Ready ==
  granted = {i \in Owners :
    CASE i = Items+1 -> "C" \in Seen
      [] Control -> "text" \in Seen
      [] i = 1 -> {"head-view", "head", "part", "blob"} \subseteq Seen
      [] OTHER -> profile \in Seen}

\* @ref LLP 0163#b8 @invariant INV-OBJECT-STREAM-PREFIX
Ordered ==
  LET ordinals == IF Control THEN <<1, 2>> ELSE <<1, 2, 3>>
      eligible == Cardinality({i \in Owners : 1..i \subseteq granted})
  IN /\ Len(effects) = eligible
     /\ \A i \in 1..Len(effects) : effects[i] = ordinals[i]
     /\ Len(reads) <= Len(effects)
     /\ \A i \in 1..Len(reads) : reads[i] = effects[i]

\* @ref LLP 0163#b8
Completes == <>(eof /\ Len(reads) = Items+1)
=============================================================================
