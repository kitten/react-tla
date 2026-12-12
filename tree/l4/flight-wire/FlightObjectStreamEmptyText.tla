---- MODULE FlightObjectStreamEmptyText ----
EXTENDS Naturals, Sequences

VARIABLES dev, timing, final, word, cursor, waiting, jobs, effects, pending, reads, eof
vars == <<dev, timing, final, word, cursor, waiting, jobs, effects, pending, reads, eof>>
Base == (IF dev THEN <<"N">> ELSE <<>>) \o <<"R", "root", "head">>
Suffix == IF final THEN <<"empty", "C">> ELSE <<"empty", "text", "C">>
BlobRows == (IF timing THEN <<"D">> ELSE <<>>) \o <<"part", "blob">>
Words == {Base \o BlobRows \o Suffix, Base \o Suffix \o BlobRows}
Seen == {word[i] : i \in 1..(cursor \div 2)}
Ordinals == IF final THEN <<"head", "empty", "C">> ELSE <<"head", "empty", "text", "C">>

Init ==
  /\ dev \in BOOLEAN /\ timing \in (IF dev THEN BOOLEAN ELSE {FALSE})
  /\ final \in BOOLEAN /\ word = <<>> /\ cursor = 0
  /\ waiting = <<>> /\ jobs = <<>> /\ effects = <<>>
  /\ reads = <<>> /\ pending = FALSE /\ eof = FALSE

Publish ==
  /\ word = <<>> /\ word' \in Words
  /\ UNCHANGED <<dev, timing, final, cursor, waiting, jobs, effects, pending, reads, eof>>

Occurrence(at) ==
  IF at % 2 = 0 THEN
    LET row == word[at \div 2]
    IN IF row = "empty" THEN "" ELSE row
  ELSE IF at > 1 /\ word[(at-1) \div 2] = "empty" THEN "empty" ELSE ""

Receive ==
  /\ cursor < 2 * Len(word) /\ cursor' = cursor + 1
  /\ LET row == Occurrence(cursor')
         item == IF row \in {"head", "empty", "text", "C"} THEN <<row>> ELSE <<>>
         released == IF row = "blob" THEN waiting
                     ELSE IF "blob" \in Seen THEN item ELSE <<>>
     IN /\ waiting' = IF row = "blob" THEN <<>>
                       ELSE IF "blob" \in Seen THEN waiting ELSE waiting \o item
        /\ jobs' = IF dev THEN jobs \o released ELSE jobs
        /\ effects' = IF dev THEN effects ELSE effects \o released
  /\ UNCHANGED <<dev, timing, final, word, pending, reads, eof>>

Service ==
  /\ jobs # <<>> /\ jobs' = Tail(jobs) /\ effects' = Append(effects, Head(jobs))
  /\ UNCHANGED <<dev, timing, final, word, cursor, waiting, pending, reads, eof>>

Demand ==
  /\ "root" \in Seen /\ ~pending /\ Len(reads) < Len(Ordinals) /\ pending' = TRUE
  /\ UNCHANGED <<dev, timing, final, word, cursor, waiting, jobs, effects, reads, eof>>

Read ==
  /\ pending /\ Len(reads) < Len(effects)
  /\ reads' = Append(reads, effects[Len(reads)+1]) /\ pending' = FALSE
  /\ UNCHANGED <<dev, timing, final, word, cursor, waiting, jobs, effects, eof>>

End ==
  /\ ~eof /\ word # <<>> /\ cursor = 2 * Len(word) /\ eof' = TRUE
  /\ UNCHANGED <<dev, timing, final, word, cursor, waiting, jobs, effects, pending, reads>>

Next == Publish \/ Receive \/ Service \/ Demand \/ Read \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0291#b1 @invariant INV-OBJECT-STREAM-EMPTY-TEXT
Ordered ==
  LET emptyReleased == \E i \in 1..Len(word): word[i] = "empty" /\ cursor > 2 * i
      registered == SelectSeq(Ordinals, LAMBDA item:
                      IF item = "empty" THEN emptyReleased ELSE item \in Seen)
  IN /\ effects \o jobs \o waiting = registered
     /\ ("blob" \notin Seen => effects = <<>> /\ jobs = <<>>)
     /\ ("blob" \in Seen => waiting = <<>>)
     /\ reads = SubSeq(effects, 1, Len(reads))

\* @ref LLP 0291#b1
Completes == <>(eof /\ reads = Ordinals)
=============================================================================
