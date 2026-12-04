---- MODULE SuspenseTransitionBoundary ----
EXTENDS Naturals
VARIABLES work, waiting, pinged

Init ==
  /\ work = "none" /\ waiting = {} /\ pinged = FALSE

Open(kind, blockers) ==
  /\ work = "none"
  /\ work' = kind /\ waiting' = blockers /\ pinged' = TRUE

Settle(token) ==
  /\ token \in waiting
  /\ (token = "action-two" => "action-one" \notin waiting)
  /\ waiting' = waiting \ {token}
  /\ pinged' = TRUE
  /\ UNCHANGED work

Consume ==
  /\ pinged /\ pinged' = FALSE
  /\ UNCHANGED <<work, waiting>>

Close ==
  /\ work' = "none" /\ waiting' = {} /\ pinged' = FALSE

Protected(kind, before) ==
  kind \notin {"none", "urgent"} /\ before.view = "content"

Async == {"async-a", "async-b"}
Actions == {"action-one", "action-two"}
Resources == {"a", "b"}
====
