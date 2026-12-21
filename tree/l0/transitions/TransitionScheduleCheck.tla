---- MODULE TransitionScheduleCheck ----
EXTENDS Naturals, Sequences
VARIABLES source, dirty, ready, phase, frame, passive, last, classes
vars == <<source, dirty, ready, phase, frame, passive, last, classes>>
Schedule == INSTANCE TransitionSchedule
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
     MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- last
S == INSTANCE SuspenseTransitionsContract WITH visible <- frame

Initial == S!Frame("content", 1, 0, FALSE, 0, 10, 10, FALSE)
Init ==
  /\ source \in {"urgent", "store", "transition"}
  /\ dirty = (source = "store")
  /\ ready = FALSE
  /\ phase = (IF dirty THEN "queued" ELSE "scheduled")
  /\ frame = Initial
  /\ passive = FALSE /\ last = "none"
  /\ classes = (IF source = "transition" THEN {"sync", "transition"} ELSE {"sync"})

Settle == ~ready /\ ready' = TRUE /\ UNCHANGED <<dirty, source, phase, frame, passive, last, classes>>
Notify ==
  /\ dirty
  /\ dirty' = FALSE
  /\ phase' = "scheduled"
  /\ UNCHANGED <<source, ready, frame, passive, last, classes>>
Render ==
  /\ ~passive /\ phase \in {"scheduled", "retry"}
  /\ (phase = "retry" => ready)
  /\ LET wrapped == source = "transition"
         next == IF ready THEN "content" ELSE IF wrapped THEN "content" ELSE "fallback"
     IN /\ frame' = S!Frame(next, 1, IF ready THEN 1 ELSE 0, wrapped /\ ~ready, 0, 10, 10, FALSE)
        /\ phase' = IF ready THEN "done" ELSE "retry"
        /\ last' = IF ready THEN "result" ELSE "preview"
        /\ passive' = TRUE
  /\ UNCHANGED <<source, dirty, ready, classes>>
Flush ==
  /\ passive /\ passive' = FALSE
  /\ UNCHANGED <<source, dirty, ready, phase, frame, last, classes>>
Next == Notify \/ Render \/ Settle \/ Flush
Spec == Init /\ [][Next]_vars /\ Schedule!FairDrain(vars, Notify, Render, Flush)

\* @ref LLP 0445#b1
PassiveStep ==
  IF last' # last THEN ~passive /\ passive'
  ELSE passive' = passive
       \/ (passive /\ ~passive' /\ UNCHANGED <<source, dirty, ready, phase, frame, classes>>)

\* @ref LLP 0445#b1
PendingLinked ==
  /\ (Init => ~ready /\ ~passive /\ last = "none")
  /\ ~ENABLED (Next /\ ~UNCHANGED <<source, classes>>)
  /\ (last = "none" => frame = Initial)
  /\ (phase = "done") = (last = "result")
  /\ (phase = "retry") = (last = "preview")
  /\ (last = "result" => ready /\ frame.value = 1)
  /\ (last # "none" =>
       Schedule!PendingFrame(Initial, frame, source, classes, last = "result"))
  /\ (~ready => ENABLED (Settle /\ Next /\ ready'))
  /\ (phase = "scheduled" /\ ~ready =>
       ENABLED (Render /\ Next /\ last' = "preview" /\ passive'))
  /\ ~ENABLED (Next /\ ((ready /\ ~ready') \/ ~PassiveStep))

\* @ref LLP 0445#b1
RECURSIVE ApplyChanges(_, _)
ApplyChanges(base, changes) ==
  IF changes = <<>> THEN base
  ELSE ApplyChanges([base EXCEPT !.title = Head(changes)], Tail(changes))
PatchBase == [title |-> "base", tag |-> 1]
Patched == [title |-> "second", tag |-> 1]
\* @ref LLP 0445#b1
PatchOrder == Init =>
  /\ T!Optimistic(ApplyChanges, PatchBase, <<"first", "second">>, Patched)
  /\ T!Optimistic(ApplyChanges, PatchBase, <<>>, PatchBase)
  /\ ~T!Optimistic(ApplyChanges, PatchBase, <<"first", "second">>, PatchBase)

\* @ref LLP 0445#b3
AfterSettlement ==
  Schedule!Progress(dirty, ready, phase # "done", passive, phase = "done" /\ ~passive)
====
