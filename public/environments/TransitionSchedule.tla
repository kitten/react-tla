---- MODULE TransitionSchedule ----
EXTENDS Naturals
\* The contracts' standalone sample bounds are unused by these predicates.
T == INSTANCE TransitionsContract WITH Values <- {}, Requests <- {}, MaxCallbackCount <- 0,
     MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- 0
S == INSTANCE SuspenseTransitionsContract WITH visible <- 0

\* @ref LLP 0445#b1
PendingFrame(before, after, source, outstanding, complete) ==
  LET wrapped == source = "transition"
      kind == IF wrapped THEN "transition" ELSE "urgent"
      participant == IF wrapped THEN {1} ELSE {}
      waiting == IF complete THEN {} ELSE participant
      shown == IF after.pending THEN {1} ELSE {}
  IN /\ source \in {"urgent", "store", "transition"}
     /\ outstanding = (IF wrapped THEN {"sync", "transition"} ELSE {"sync"})
     /\ before.view = "content" /\ before.identity # 0 /\ ~before.pending
     /\ S!Allows(before, after, kind, complete)
     /\ T!Pending(participant, waiting, shown)
     /\ (complete => ~after.pending)
     /\ (~complete => after.view = (IF wrapped THEN "content" ELSE "fallback"))

\* @ref LLP 0445#b3
FairDrain(vars, deliver, publish, flush) ==
  /\ WF_vars(deliver)
  /\ WF_vars(publish)
  /\ WF_vars(flush)

\* @ref LLP 0445#b3
Progress(dirty, ready, pending, passive, drained) ==
  /\ dirty ~> ~dirty
  /\ (pending /\ ready) ~> ~pending
  /\ passive ~> ~passive
  /\ ready ~> drained
====
