---- MODULE RenderPhaseContract ----
\* Public render walk over a chain of length 1..MaxSize.
\* A node is a unit of work, not necessarily a component. A host leaf counts.
\* The checked size and deferred identities are supplied by the configuration.
\* The render class and the yield flag are inputs.
\* Lane selection and the task heap are assumed, not reproduced.
\*
\* Assumed from LaneSelection, and not checked here: sync is chosen before
\* a deferred class, the deferred choice is one class, and a later deferred
\* class may be chosen. The caller passes that class.
\*
\* Assumed from SchedulerContract, and not checked here: a host yield skips
\* an unexpired task, an expired task still starts, and a continuation keeps
\* its expiration. The caller passes the yield flag. A resumed walk keeps
\* the class it started with.

EXTENDS Integers, FiniteSets, TLC

CONSTANTS MaxSize, DeferredClasses
ASSUME /\ MaxSize \in Nat /\ MaxSize >= 1
       /\ IsFiniteSet(DeferredClasses)
       /\ DeferredClasses \cap {"sync", "none"} = {}

Classes == {"sync"} \cup DeferredClasses
\* Only deferred identities are interchangeable. The spec and its
\* state and action checks use only membership and equality on them.
DeferredSymmetry == Permutations(DeferredClasses)
Sizes == 1..MaxSize

VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
vars == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>

Init ==
  /\ span = 1
  /\ renderClass = "none"
  /\ yieldFlag = FALSE
  /\ phase = "idle"
  /\ begun = 0
  /\ done = 0
  /\ attempt = 0
  /\ recorded = 0

SetYield(flag) ==
  /\ phase # "paused"
  /\ yieldFlag # flag
  /\ yieldFlag' = flag
  /\ UNCHANGED <<span, renderClass, phase, begun, done, attempt, recorded>>

Start(class, size) ==
  /\ phase \in {"idle", "unwound", "finished"}
  /\ attempt' = attempt + 1
  /\ span' = size
  /\ renderClass' = class
  /\ phase' = "open"
  /\ begun' = 0
  /\ done' = 0
  /\ UNCHANGED <<yieldFlag, recorded>>

Begin ==
  /\ phase = "open"
  /\ begun < span
  /\ begun' = begun + 1
  /\ UNCHANGED <<span, renderClass, yieldFlag, phase, done, attempt, recorded>>

\* The leaf's complete returns through every parent. One step records the tree.
Complete ==
  /\ phase = "open"
  /\ begun = span
  /\ done = 0
  /\ done' = span
  /\ phase' = "finished"
  /\ recorded' = attempt
  /\ UNCHANGED <<span, renderClass, yieldFlag, begun, attempt>>

Yield ==
  /\ phase = "open"
  /\ renderClass \in DeferredClasses
  /\ yieldFlag
  /\ begun < span
  /\ phase' = "paused"
  /\ UNCHANGED <<span, renderClass, yieldFlag, begun, done, attempt, recorded>>

Resume ==
  /\ phase = "paused"
  /\ phase' = "open"
  /\ UNCHANGED <<span, renderClass, yieldFlag, begun, done, attempt, recorded>>

Unwind ==
  /\ phase \in {"open", "paused"}
  /\ begun > 0
  /\ done = 0
  /\ phase' = "unwound"
  /\ begun' = 0
  /\ UNCHANGED <<span, renderClass, yieldFlag, done, attempt, recorded>>

Restart(class, size) ==
  /\ phase \in {"open", "paused"}
  /\ class # renderClass
  /\ attempt' = attempt + 1
  /\ span' = size
  /\ renderClass' = class
  /\ phase' = "open"
  /\ begun' = 0
  /\ done' = 0
  /\ UNCHANGED <<yieldFlag, recorded>>

OtherSteps ==
  \/ \E flag \in BOOLEAN : SetYield(flag)
  \/ Begin
  \/ Complete
  \/ Yield
  \/ Resume
  \/ Unwind

AttemptSteps ==
  \/ \E class \in Classes, size \in Sizes : Start(class, size)
  \/ \E class \in Classes, size \in Sizes : Restart(class, size)

Next == OtherSteps \/ AttemptSteps
Behavior(next) == Init /\ [][next]_vars
Spec == Behavior(Next)

WholeTreeOrNothing ==
  (done = 0 \/ done = span) /\ begun >= 0 /\ begun <= span

RecordedWalkIsComplete ==
  recorded = 0 \/
  (recorded <= attempt /\ (recorded # attempt \/ (phase = "finished" /\ done = span)))

PausedWalkIsResumable ==
  phase # "paused" \/
  (renderClass \in DeferredClasses /\ yieldFlag /\ begun < span /\ done = 0 /\ recorded # attempt)

UnwoundRecordsNothing ==
  phase # "unwound" \/ recorded # attempt

SyncDoesNotYield ==
  renderClass # "sync" \/ phase # "paused"

====
