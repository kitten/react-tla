---- MODULE FlightObjectError ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLE s

Items == <<"first", "second">>
ProducerError == "producer error"
Observation(answer, ended) == [result |-> answer, afterEOF |-> ended]

Init ==
  s = [applied |-> 0, consumed |-> 0, cut |-> 0, queue |-> <<>>,
       pending |-> TRUE, pendingAtError |-> FALSE, secondDirect |-> FALSE,
       stored |-> "none", ended |-> FALSE,
       rejections |-> 0, reads |-> <<>>]

Publish ==
  /\ s.applied < Len(Items)
  /\ LET item == Items[s.applied + 1] IN
     s' = [s EXCEPT !.applied = @ + 1,
                    !.consumed = IF s.pending THEN @ + 1 ELSE @,
                    !.secondDirect = s.applied = 1 /\ s.pending,
                    !.queue = IF s.pending THEN @ ELSE Append(@, item),
                    !.reads = IF s.pending THEN Append(@, Observation(item, FALSE)) ELSE @,
                    !.pending = FALSE]

ApplyError ==
  /\ s.applied = Len(Items)
  /\ s.stored = "none"
  /\ s' = [s EXCEPT !.cut = s.consumed, !.queue = <<>>,
                    !.stored = ProducerError, !.pendingAtError = s.pending,
                    !.pending = FALSE,
                    !.rejections = IF s.pending THEN 1 ELSE 0,
                    !.reads = IF s.pending THEN Append(@, Observation(ProducerError, FALSE))
                              ELSE @]

End ==
  /\ s.stored # "none"
  /\ ~s.ended
  /\ s' = [s EXCEPT !.ended = TRUE,
                    !.stored = IF Fault = "replace stored error at EOF"
                               THEN "connection error" ELSE @]

Read ==
  /\ ~s.pending
  /\ s.rejections = 0 \/
     (s.rejections = 1 /\ (s.ended \/ Fault = "repeat before EOF"))
  /\ IF s.stored # "none"
     THEN LET result == IF s.rejections = 1 /\ Fault = "done on repeat"
                        THEN "done" ELSE s.stored
              history == IF s.rejections = 1 /\ Fault = "omit first rejection"
                         THEN SubSeq(s.reads, 1, s.cut) ELSE s.reads
          IN s' = [s EXCEPT !.rejections = @ + 1,
                            !.reads = Append(history, Observation(result, s.ended))]
     ELSE IF Len(s.queue) > 0
          THEN s' = [s EXCEPT !.consumed = @ + 1, !.queue = Tail(@),
                             !.reads = Append(@, Observation(Head(s.queue), FALSE))]
          ELSE s' = [s EXCEPT !.pending = TRUE]

Spec == Init /\ [][Publish \/ ApplyError \/ End \/ Read]_s

\* @ref LLP 0281#b1
StoredError ==
  IF s.stored = "none"
  THEN /\ ~s.ended
       /\ s.queue = SubSeq(Items, s.consumed + 1, s.applied)
       /\ s.pending => Len(s.queue) = 0
  ELSE /\ s.stored = ProducerError
       /\ s.applied = Len(Items)
       /\ s.cut = s.consumed
       /\ s.queue = <<>>
       /\ ~s.pending

\* @ref LLP 0281#b2
ReadHistory ==
  /\ Len(s.reads) = s.consumed + s.rejections
  /\ \A i \in 1..s.consumed : s.reads[i] = Observation(Items[i], FALSE)
  /\ \A i \in 1..s.rejections : s.reads[s.consumed + i].result = ProducerError
  /\ s.rejections = 2 => s.reads[s.consumed + 2].afterEOF

\* Negated reachability goals used by the standalone check.
NoPendingRejectionCut ==
  ~(s.rejections = 2 /\ s.cut = 2 /\ s.secondDirect /\ s.pendingAtError /\
    s.reads[3] = Observation(ProducerError, FALSE))

NoQueuedErrorCut ==
  ~(s.rejections = 2 /\ s.cut = 1 /\ ~s.pendingAtError /\
    s.reads[2] = Observation(ProducerError, TRUE))
====
