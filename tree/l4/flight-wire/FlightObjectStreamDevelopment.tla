---- MODULE FlightObjectStreamDevelopment ----
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES timing, word, cursor, io, handleDebug, blobDebug, pendingCount,
          tail, waiting, jobs, effects, pending, reads, eof
vars == <<timing, word, cursor, io, handleDebug, blobDebug, pendingCount,
          tail, waiting, jobs, effects, pending, reads, eof>>
SetOf(s) == {s[i] : i \in 1..Len(s)}
Base == <<"N", "R", "root", "prefix-view", "prefix", "head-view", "head">>
Local == <<"text", "view", "C">>
BlobRows == IF timing THEN <<"D", "part", "blob">> ELSE <<"part", "blob">>
Words == {Base \o SubSeq(Local, 1, k) \o BlobRows \o SubSeq(Local, k+1, 3) :
            k \in 0..3}
Seen == {word[i] : i \in 1..(cursor \div 2)}
Ordinals == <<1, 2, 3, 4, 5>>
Owner(row) == CASE row = "text" -> 3 [] row = "view" -> 4 [] OTHER -> 5

Init ==
  /\ timing \in BOOLEAN /\ word = <<>> /\ cursor = 0 /\ io = FALSE
  /\ handleDebug = FALSE /\ blobDebug = FALSE /\ pendingCount = 1
  /\ tail = FALSE /\ waiting = <<>> /\ jobs = <<>> /\ effects = <<>>
  /\ pending = FALSE /\ reads = <<>> /\ eof = FALSE

Publish ==
  /\ word = <<>> /\ word' \in Words
  /\ UNCHANGED <<timing, cursor, io, handleDebug, blobDebug, pendingCount,
                 tail, waiting, jobs, effects, pending, reads, eof>>

StartIO ==
  /\ ~io /\ io' = TRUE
  /\ UNCHANGED <<timing, word, cursor, handleDebug, blobDebug, pendingCount,
                 tail, waiting, jobs, effects, pending, reads, eof>>

Dispatch(row) ==
  /\ handleDebug' = (handleDebug \/ (row = "R" /\ io))
  /\ blobDebug' = (blobDebug \/ row = "D")
  /\ pendingCount' = CASE row \in {"R", "head"} -> pendingCount + 1
                       [] row \in {"root", "C", "blob"} -> pendingCount - 1
                       [] OTHER -> pendingCount
  /\ tail' = CASE row = "head" -> TRUE [] row = "C" -> FALSE [] OTHER -> tail
  /\ CASE row = "prefix" ->
       /\ effects' = Append(effects, 1) /\ UNCHANGED <<waiting, jobs>>
     [] row = "head" ->
       /\ waiting' = <<2>> /\ UNCHANGED <<effects, jobs>>
     [] row = "blob" ->
       /\ jobs' = jobs \o waiting \o (IF io THEN <<0>> ELSE <<>>)
       /\ waiting' = <<>> /\ UNCHANGED effects
     [] row \in SetOf(Local) ->
       /\ tail
       /\ IF "blob" \in Seen
          THEN /\ jobs' = Append(jobs, Owner(row)) /\ UNCHANGED waiting
          ELSE /\ waiting' = Append(waiting, Owner(row)) /\ UNCHANGED jobs
       /\ UNCHANGED effects
     [] OTHER -> UNCHANGED <<waiting, jobs, effects>>

Receive ==
  /\ cursor < 2 * Len(word) /\ cursor' = cursor + 1
  /\ IF cursor' % 2 = 0 THEN Dispatch(word[cursor' \div 2])
      ELSE UNCHANGED <<handleDebug, blobDebug, pendingCount, tail, waiting, jobs, effects>>
  /\ UNCHANGED <<timing, word, io, pending, reads, eof>>

Service ==
  /\ jobs # <<>> /\ jobs' = Tail(jobs)
  /\ effects' = IF Head(jobs) = 0 THEN effects ELSE Append(effects, Head(jobs))
  /\ UNCHANGED <<timing, word, cursor, io, handleDebug, blobDebug,
                 pendingCount, tail, waiting, pending, reads, eof>>

Demand ==
  /\ "root" \in Seen /\ ~pending /\ Len(reads) < 5 /\ pending' = TRUE
  /\ UNCHANGED <<timing, word, cursor, io, handleDebug, blobDebug,
                 pendingCount, tail, waiting, jobs, effects, reads, eof>>

Read ==
  /\ pending /\ Len(reads) < Len(effects)
  /\ reads' = Append(reads, effects[Len(reads)+1]) /\ pending' = FALSE
  /\ UNCHANGED <<timing, word, cursor, io, handleDebug, blobDebug,
                 pendingCount, tail, waiting, jobs, effects, eof>>

End ==
  /\ ~eof /\ word # <<>> /\ cursor = 2 * Len(word) /\ eof' = TRUE
  /\ UNCHANGED <<timing, word, cursor, io, handleDebug, blobDebug,
                 pendingCount, tail, waiting, jobs, effects, pending, reads>>

Next == Publish \/ StartIO \/ Receive \/ Service \/ Demand \/ Read \/ End
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0263#b1 @invariant INV-OBJECT-STREAM-DEV-BOUNDARY
Boundary ==
  /\ blobDebug = ("D" \in Seen)
  /\ (handleDebug => io /\ "R" \in Seen)
  /\ pendingCount = Cardinality(
       {key \in {"root", "stream", "blob"} :
         CASE key = "root" -> "root" \notin Seen
           [] key = "stream" -> "R" \in Seen /\ "C" \notin Seen
           [] OTHER -> "head" \in Seen /\ "blob" \notin Seen})
  /\ tail = ("head" \in Seen /\ "C" \notin Seen)
  /\ (eof => pendingCount = 0)

\* @ref LLP 0263#b1 @invariant INV-OBJECT-STREAM-DEV-SERVICE
Ordered ==
  LET registered == SelectSeq(Ordinals, LAMBDA i:
                      CASE i = 1 -> "prefix" \in Seen
                        [] i = 2 -> "head" \in Seen
                        [] OTHER -> Local[i-2] \in Seen)
      queued == SelectSeq(jobs, LAMBDA job: job # 0)
  IN /\ registered = effects \o queued \o waiting
     /\ ("blob" \notin Seen => Len(effects) <= 1 /\ jobs = <<>>)
     /\ ("blob" \in Seen => waiting = <<>>)
     /\ effects = SubSeq(Ordinals, 1, Len(effects))
     /\ reads = SubSeq(effects, 1, Len(reads))

\* @ref LLP 0263#b1
Completes == <>(eof /\ Len(reads) = 5 /\ jobs = <<>>)
=============================================================================
