---- MODULE PriorityEntries ----
EXTENDS Naturals, Sequences
VARIABLES kind, fail, phase, sample, pending, value
vars == <<kind,fail,phase,sample,pending,value>>

Init ==
  /\ kind \in {"discreteUpdates","deferredUpdates","flushSyncFromReconciler"}
  /\ fail \in BOOLEAN /\ phase = "start" /\ sample = "none"
  /\ pending = FALSE /\ value = 0

Default == kind = "deferredUpdates"
Batch == kind = "flushSyncFromReconciler"
Priority == IF Default THEN "Default" ELSE "Discrete"
Inner == IF Default THEN "Discrete" ELSE "Default"
Scoped ==
  LET after == IF Batch THEN 1 ELSE 0
      visible == IF Priority = "Discrete" THEN 1 ELSE after
  IN /\ phase = "start" /\ phase' = "scope"
     /\ sample' = [prior |-> "Continuous", empty |-> FALSE, entered |-> Priority,
                   args |-> IF kind = "discreteUpdates" THEN <<1,2,3,4>> ELSE <<>>,
                   inner |-> Inner, returned |-> Priority, lane |-> Priority,
                   inside |-> value, result |-> IF fail THEN "throw" ELSE "token",
                   restored |-> "Continuous", after |-> after, sync |-> FALSE, flushed |-> visible]
     /\ value' = visible /\ UNCHANGED pending

Event(label) == <<label, TRUE, TRUE>>
Commit == <<Event("render"), Event("layout"), Event("callback")>>
Passive == <<Event("passive")>>
Dispose == <<Event("cleanup")>>
Paint ==
  /\ phase = "scope" /\ phase' = "paint"
  /\ pending' = (value = 0) /\ value' = 1
  /\ sample' = [published |-> value', events |-> Commit \o (IF pending' THEN <<>> ELSE Passive),
                callbacks |-> <<value'>>, outside |-> FALSE]
Effects ==
  /\ phase = "paint" /\ phase' = "effects" /\ UNCHANGED value
  /\ sample' = [published |-> value, events |-> IF pending THEN Passive ELSE <<>>,
                callbacks |-> <<>>, first |-> pending, second |-> FALSE]
  /\ pending' = FALSE
SyncUpdate ==
  /\ phase = "effects" /\ phase' = "update" /\ UNCHANGED pending
  /\ value' = 2
  /\ sample' = [published |-> value', events |-> Commit \o Dispose \o Passive,
                callbacks |-> <<value'>>, syncLane |-> "Discrete", before |-> value,
                flushedWork |-> FALSE]
Remove ==
  /\ phase = "update" /\ phase' = "removed" /\ UNCHANGED pending
  /\ value' = 0
  /\ sample' = [published |-> value', events |-> Dispose, callbacks |-> <<>>, detached |-> TRUE]

Next == UNCHANGED <<kind, fail>> /\ (Scoped \/ Paint \/ Effects \/ SyncUpdate \/ Remove)
Spec == Init /\ [][Next]_vars

Restored ==
  /\ sample.prior = "Continuous" /\ sample.restored = sample.prior
  /\ sample.returned = sample.entered
  /\ sample.result = (IF fail THEN "throw" ELSE "token")
\* @ref LLP 0409#b1
DeferredScope ==
  phase = "scope" /\ Default =>
    Restored /\ sample.entered = "Default" /\ sample.inner = "Discrete" /\ sample.args = <<>>
\* @ref LLP 0409#b2
DiscreteScope ==
  phase = "scope" /\ kind = "discreteUpdates" =>
    Restored /\ sample.entered = "Discrete" /\ sample.inner = "Default" /\ sample.args = <<1,2,3,4>>
\* @ref LLP 0409#b3
FlushOnExit ==
  phase = "scope" /\ Batch =>
    Restored /\ sample.entered = "Discrete" /\ sample.inner = "Default"
    /\ sample.args = <<>> /\ sample.inside = 0 /\ sample.after = 1
\* @ref LLP 0409#b4
SyncContext ==
  /\ (phase = "scope" => ~sample.sync /\ sample.flushed = (IF Default THEN 0 ELSE 1))
  /\ (phase = "update" => ~sample.flushedWork)
  /\ (phase \notin {"start","scope"} => \A i \in DOMAIN sample.events : sample.events[i][3])
\* @ref LLP 0409#b5
RenderContext ==
  /\ (phase = "paint" => ~sample.outside)
  /\ (phase \notin {"start","scope"} => \A i \in DOMAIN sample.events : sample.events[i][2])
Labels == [i \in DOMAIN sample.events |-> sample.events[i][1]]
\* @ref LLP 0409#b6
PassiveDrain ==
  CASE phase = "scope" -> ~sample.empty
    [] phase = "paint" -> Labels = IF Default THEN <<"render","layout","callback">>
                                     ELSE <<"render","layout","callback","passive">>
    [] phase = "effects" -> sample.first = Default /\ ~sample.second
                              /\ Labels = (IF Default THEN <<"passive">> ELSE <<>>)
    [] phase = "update" -> Labels = <<"render","layout","callback","cleanup","passive">>
    [] phase = "removed" -> Labels = <<"cleanup">>
    [] OTHER -> TRUE
\* @ref LLP 0409#b7
QueuedRequest ==
  /\ (phase = "scope" => sample.lane = (IF Default THEN "Default" ELSE "Discrete")
       /\ sample.inside = 0 /\ sample.after = (IF Batch THEN 1 ELSE 0))
  /\ (phase = "paint" => sample.published = 1 /\ sample.callbacks = <<1>>)
  /\ (phase = "effects" => sample.published = 1 /\ sample.callbacks = <<>>)
\* @ref LLP 0409#b8
SyncRequest ==
  /\ (phase = "update" => sample.syncLane = "Discrete" /\ sample.before = 1
        /\ sample.published = 2 /\ sample.callbacks = <<2>>)
  /\ (phase = "removed" => sample.published = 0 /\ sample.detached /\ sample.callbacks = <<>>)
====
