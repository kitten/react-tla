---- MODULE DOMEventPriority ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea
\* ReactDOMEventListener.js:94-155,312-433; ReactDOMUpdateBatching.js:27-64;
\* ReactDOMUpdatePriority.js:35-45; ReactFiberRootScheduler.js:165-227,310.
EXTENDS DOMEventPriorityContract, Naturals, Sequences
CONSTANTS Kinds, Budget, Sync, Deferred, DeferredClassCount
VARIABLES pending, selected, remaining, observations, history
vars == <<pending, selected, remaining, observations, history>>
Lane == INSTANCE LaneSelection

Init ==
  /\ Lane!Init
  /\ remaining = Budget
  /\ observations = <<>>
  /\ history = <<>>

Admit(kind, ambient) ==
  LET class == UpdateClass(kind, ambient)
  IN /\ Lane!Request(class)
     /\ observations' = Append(observations, [kind |-> kind, ambient |-> ambient, class |-> class])
     /\ UNCHANGED history

Event ==
  /\ remaining > 0
  /\ \E kind \in Kinds, ambient \in {"none", "sync", "continuous"} : Admit(kind, ambient)
  /\ remaining' = remaining - 1

Flush(reason, class) ==
  /\ Lane!Select({class}, {})
  /\ history' = Append(history, [reason |-> reason, class |-> class])
  /\ UNCHANGED <<remaining, observations>>

Checkpoint == Flush("checkpoint", Sync)
ControlledExit == Flush("restore", Sync)
Schedule == \E class \in Deferred : Flush("task", class)
Next == Event \/ Checkpoint \/ ControlledExit \/ Schedule
Spec == Init /\ [][Next]_vars

Expected(kind, ambient) ==
  CASE kind \in {"click", "input", "keydown"} -> Sync
    [] kind \in {"mousemove", "scroll", "pointermove"} -> "continuous"
    [] ambient = "none" -> "default"
    [] OTHER -> ambient

Served(why, lane) ==
  /\ history' = Append(history, [reason |-> why, class |-> lane])
  /\ pending' = pending \ {lane} /\ selected' = {lane}
  /\ UNCHANGED <<observations, remaining>>

\* @ref LLP 0309#b1
PriorityAdmission ==
  /\ \A i \in DOMAIN observations :
       LET item == observations[i] IN item.class = Expected(item.kind, item.ambient)
  /\ (remaining > 0 =>
       \A k \in Kinds, a \in {"none", "sync", "continuous"} :
         LET lane == Expected(k, a)
         IN ENABLED (Next /\ remaining' = remaining - 1 /\ pending' = pending \cup {lane} /\
                     observations' = Append(observations, [kind |-> k, ambient |-> a, class |-> lane]) /\
                     UNCHANGED <<selected, history>>))
  /\ IF Sync \in pending
     THEN /\ ENABLED (Checkpoint /\ Next /\ Served("checkpoint", Sync))
          /\ ENABLED (ControlledExit /\ Next /\ Served("restore", Sync))
     ELSE \A lane \in pending : ENABLED (Schedule /\ Next /\ Served("task", lane))

\* @ref LLP 0309#b2
FlushBoundary == [][
  history' # history =>
    LET entry == history'[Len(history')]
    IN /\ entry.reason \in {"task", "restore", "checkpoint"}
       /\ entry.class \in pending
       /\ (entry.reason = "task" => Sync \notin pending /\ entry.class \in Deferred)
       /\ (entry.reason \in {"restore", "checkpoint"} => entry.class = Sync)
       /\ Served(entry.reason, entry.class)
]_vars

====
