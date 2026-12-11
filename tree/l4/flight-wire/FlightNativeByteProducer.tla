---- MODULE FlightNativeByteProducer ----
EXTENDS Naturals, Sequences

CONSTANT Alternate
VARIABLES word, piped, offered, received, offset, queue, observed, reader, owed, done, eof

vars == <<word, piped, offered, received, offset, queue, observed, reader, owed, done, eof>>
Windows == IF Alternate THEN <<<<58>>, <<0, 44, 255>>>> ELSE <<<<145, 0, 10>>, <<254, 58>>>>
Payload == Windows[1] \o Windows[2]
Frames == <<<<"r", <<>>>>, <<"root", <<>>>>,
            <<"b", Windows[1]>>, <<"b", Windows[2]>>, <<"C", <<>>>>>>
Prefix(s, n) == SubSeq(s, 1, n)
Min(a, b) == IF a < b THEN a ELSE b
Flatten(q) == IF Len(q) = 0 THEN <<>> ELSE
  LET RECURSIVE Join(_)
      Join(i) == IF i = 0 THEN <<>> ELSE Join(i - 1) \o q[i]
  IN Join(Len(q))

Init ==
  /\ word = <<>> /\ piped = FALSE /\ offered = 0 /\ received = 0 /\ offset = 0
  /\ queue = <<>> /\ observed = <<>> /\ reader = "none" /\ owed = 0 /\ done = FALSE /\ eof = FALSE

Produce ==
  /\ Len(word) < 5
  /\ LET i == Len(word) + 1 IN
       word' = Append(word, Frames[i])
  /\ UNCHANGED <<piped, offered, received, offset, queue, observed, reader, owed, done, eof>>

Pipe ==
  /\ ~piped /\ piped' = TRUE
  /\ UNCHANGED <<word, offered, received, offset, queue, observed, reader, owed, done, eof>>

Offer ==
  /\ piped /\ offered < Len(word)
  /\ offered' \in (offered + 1)..Len(word)
  /\ UNCHANGED <<word, piped, received, offset, queue, observed, reader, owed, done, eof>>

Ready == owed > 0 /\ (queue # <<>> \/ received = 5)
Receive ==
  /\ received < offered /\ ~Ready
  /\ LET payload == word[received + 1][2] IN
       IF payload = <<>> THEN
         /\ received' = received + 1 /\ UNCHANGED <<offset, queue>>
       ELSE
         \E last \in (offset + 1)..Len(payload):
           /\ queue' = Append(queue, SubSeq(payload, offset + 1, last))
           /\ IF last = Len(payload)
              THEN /\ received' = received + 1 /\ offset' = 0
              ELSE /\ UNCHANGED received /\ offset' = last
  /\ UNCHANGED <<word, piped, offered, observed, reader, owed, done, eof>>

End ==
  /\ received = 5 /\ ~eof /\ eof' = TRUE
  /\ UNCHANGED <<word, piped, offered, received, offset, queue, observed, reader, owed, done>>

Attach ==
  /\ received >= 2 /\ reader = "none" /\ reader' \in {"default", "byob"}
  /\ UNCHANGED <<word, piped, offered, received, offset, queue, observed, owed, done, eof>>

Call ==
  /\ reader # "none" /\ owed = 0 /\ ~done
  /\ reader = "default" \/ received < 4 \/ queue # <<>> \/ received = 5
  /\ IF reader = "default" THEN owed' = 1 ELSE owed' \in {2, 4}
  /\ UNCHANGED <<word, piped, offered, received, offset, queue, observed, reader, done, eof>>

RECURSIVE Drop(_, _)
Drop(q, n) == IF n = 0 THEN q ELSE
  IF n < Len(Head(q)) THEN <<SubSeq(Head(q), n + 1, Len(Head(q)))>> \o Tail(q)
  ELSE Drop(Tail(q), n - Len(Head(q)))
Count == IF reader = "default" THEN Len(Head(queue)) ELSE Min(owed, Len(Flatten(queue)))

Service ==
  /\ Ready
  /\ IF queue = <<>> THEN
       /\ done' = TRUE /\ UNCHANGED <<queue, observed>>
     ELSE
       /\ observed' = observed \o Prefix(Flatten(queue), Count)
       /\ queue' = Drop(queue, Count) /\ UNCHANGED done
  /\ owed' = 0
  /\ UNCHANGED <<word, piped, offered, received, offset, reader, eof>>

Next == Produce \/ Pipe \/ Offer \/ Receive \/ End \/ Attach \/ Call \/ Service
Spec == Init /\ [][Next]_vars
        /\ WF_vars(Produce) /\ WF_vars(Pipe) /\ WF_vars(Offer) /\ WF_vars(Receive)
        /\ WF_vars(End) /\ WF_vars(Call) /\ WF_vars(Service)

\* @ref LLP 0211#b1 @invariant INV-NATIVE-BYTE-WORD
OrderedWord ==
  /\ word = Prefix(Frames, Len(word))
  /\ received <= offered /\ offered <= Len(word)
  /\ ~piped => offered = 0
  /\ eof => received = 5

Arrived == CASE received < 2 -> 0
             [] received = 2 -> offset
             [] received = 3 -> Len(Windows[1]) + offset
             [] OTHER -> Len(Payload)

\* @ref LLP 0211#b2 @invariant INV-NATIVE-BYTE-PREFIX
OrderedBytes ==
  /\ observed \o Flatten(queue) = Prefix(Payload, Arrived)
  /\ observed = Prefix(Payload, Len(observed))
  /\ done => received = 5 /\ observed = Payload /\ queue = <<>> /\ owed = 0

\* @ref LLP 0211#b2
ReadShape == [][observed' # observed => owed > 0 /\ queue # <<>> /\
  Len(observed') - Len(observed) =
    (IF reader = "default" THEN Len(Head(queue)) ELSE Min(owed, Len(Flatten(queue))))]_vars

\* @ref LLP 0211#b3
Complete == <>eof /\ (owed > 0 ~> owed = 0) /\ (reader # "none" ~> done)

====
