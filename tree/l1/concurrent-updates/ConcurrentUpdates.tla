---- MODULE ConcurrentUpdates ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxSize, Hook, DeferredClasses, DeferredClassCount,
          MaxUpdates, MaxAttempts, MaxCommits
ASSUME Hook \in 2..MaxSize
Sync == "sync"
Deferred == DeferredClasses
InitialValue == <<>>
Apply(prior, call) == Append(prior, call.id)

VARIABLES requests, acknowledged, value, calculations
VARIABLES pending, selected
VARIABLES span, renderClass, yieldFlag, phase, begun, done, attempt, recorded
VARIABLES rootPending, fiberLanes, childLanes, wipLanes, wipChildren, cleared
VARIABLES staged, sharedPending, durable
VARIABLES submitted, screen, cut, candidate, commits

Q == INSTANCE UpdateQueueContract
L == INSTANCE LaneSelection
R == INSTANCE RenderPhaseContract
F == INSTANCE FiberLanesBoundary
H == INSTANCE HookPendingBoundary
P == INSTANCE ConcurrentUpdatesContract WITH receipts <- acknowledged

qv == <<requests, acknowledged, value, calculations>>
lv == <<pending, selected>>
rv == <<span, renderClass, yieldFlag, phase, begun, done, attempt, recorded>>
fv == <<rootPending, fiberLanes, childLanes, wipLanes, wipChildren, cleared>>
hv == <<staged, sharedPending, durable>>
av == <<cut, candidate>>
pub == <<screen, commits>>
vars == <<qv, lv, rv, fv, hv, submitted, av, pub>>
Init ==
  /\ Q!Init /\ L!Init /\ R!Init /\ F!Init /\ H!Init /\ P!Init
  /\ cut = 0 /\ candidate = <<>> /\ commits = 0

Outstanding(items, receipts) == {items[i].lane : i \in DOMAIN items \ receipts}
Ids(items) == {items[i].id : i \in DOMAIN items}
ReadIds(items, receipts, included) ==
  SelectSeq(items, LAMBDA call: call.id \in receipts \/ call.lane \in included)

Dispatch(lane) ==
  LET call == [id |-> Len(submitted) + 1, lane |-> lane]
  IN /\ submitted' = Append(submitted, call)
     /\ Q!Submit(call, lane, calculations)
     /\ H!Dispatch(call) /\ F!Stage(lane)
     /\ UNCHANGED <<lv, rv, av, pub>>

Transfer ==
  /\ H!Transfer /\ F!Propagate({staged[i].lane : i \in DOMAIN staged})
  /\ UNCHANGED <<qv, lv, rv, submitted, av, pub>>

Idle == phase \in {"idle", "unwound"} \/ (phase = "finished" /\ cut = 0)
Reoffer(lane) ==
  /\ Idle /\ lane \in rootPending \ pending
  /\ L!Request(lane)
  /\ UNCHANGED <<qv, rv, fv, hv, submitted, av, pub>>

\* Select reserves lanes in the abstract leaf. It does not clear physical
\* root.pendingLanes. An abandoned reservation is reoffered before selection.
\* Entanglement is a supplied input over live deferred work of this hook.
Prepare(lane, extra, size) ==
  /\ Idle /\ pending = rootPending /\ staged = <<>>
  /\ extra \subseteq pending \ {lane}
  /\ lane = Sync => extra = {}
  /\ L!Select({lane}, extra)
  /\ R!Start(lane, size)
  /\ F!Read(selected')
  /\ UNCHANGED <<qv, fv, hv, submitted, av, pub>>

Walk ==
  /\ (R!Yield \/ R!Resume \/ \E flag \in BOOLEAN : R!SetYield(flag))
  /\ UNCHANGED <<qv, lv, fv, hv, submitted, av, pub>>

Begin ==
  /\ R!Begin
  /\ IF begun' = Hook
     THEN /\ H!Drain /\ F!Clear
          /\ cut' = Len(durable') + 1
          /\ candidate' = LET calls == ReadIds(durable', acknowledged, selected)
                          IN [i \in DOMAIN calls |-> calls[i].id]
     ELSE UNCHANGED <<hv, fv, av>>
  /\ UNCHANGED <<qv, lv, submitted, pub>>

Discard ==
  /\ R!Unwind /\ F!Restore
  /\ cut' = 0 /\ candidate' = <<>>
  /\ UNCHANGED <<qv, lv, hv, submitted, pub>>

Finish ==
  /\ R!Complete /\ F!Restore
  /\ UNCHANGED <<qv, lv, hv, submitted, av, pub>>

Commit ==
  /\ phase = "finished" /\ cut > 0
  /\ Q!Publish(selected, cut, <<>>)
  /\ screen' = candidate
  /\ F!Commit(Outstanding(submitted, acknowledged'),
              Outstanding(durable \o sharedPending, acknowledged'))
  /\ commits' = commits + 1
  /\ cut' = 0 /\ candidate' = <<>>
  /\ UNCHANGED <<lv, rv, hv, submitted>>

Next ==
  \/ Transfer \/ Begin \/ Walk \/ Discard \/ Finish \/ Commit
  \/ \E lane \in L!Classes : Dispatch(lane) \/ Reoffer(lane)
  \/ \E lane \in L!Classes, extra \in SUBSET Deferred, size \in Hook..MaxSize :
       Prepare(lane, extra, size)
Spec == Init /\ [][Next]_vars
Bound == Len(submitted) <= MaxUpdates /\ attempt <= MaxAttempts /\ commits <= MaxCommits

\* @ref LLP 0041#b1 @source DERIVED
DurableDrain == durable \o sharedPending \o staged = submitted

\* @ref LLP 0041#b2 @source DERIVED
LaneCoverage ==
  LET needed == Outstanding(submitted, acknowledged)
      propagated == Outstanding(durable \o sharedPending, acknowledged)
  IN /\ needed \subseteq rootPending
     /\ needed \subseteq fiberLanes[Hook]
     /\ \A n \in F!Ancestors : propagated \subseteq childLanes[n]
     /\ cleared \/ (needed \subseteq wipLanes[Hook] /\
                    \A n \in F!Ancestors : propagated \subseteq wipChildren[n])

\* @ref LLP 0041#b2 @source DERIVED
LaneRemoval ==
  [][\A i \in DOMAIN submitted :
    submitted[i].lane \in rootPending \ rootPending' =>
      i \in acknowledged' /\ (i \in acknowledged \/ submitted[i].lane \in selected)]_vars

\* @ref LLP 0041#b3 @source DERIVED
SafeHandoff ==
  /\ pending \subseteq rootPending
  /\ (cut > 0 => /\ begun >= Hook /\ cut = Len(durable) + 1
                 /\ acknowledged \subseteq 1..(cut - 1))
  /\ (phase = "finished" /\ cut > 0 =>
        /\ recorded = attempt /\ done = span
        /\ renderClass \in selected /\ F!Read(selected))

\* Reference render folds the dispatch ledger from scratch. Neither WIP,
\* the durable handoff nor the queue child supplies its inputs.
Reference ==
  SelectSeq([i \in 1..(cut - 1) |-> i],
            LAMBDA i: i \in acknowledged \/ submitted[i].lane \in selected)

\* @ref LLP 0041#b4 @invariant INV-RESUME @source DERIVED
ResumeEquivalent ==
  [][commits' # commits =>
       /\ phase = "finished" /\ recorded = attempt /\ cut > 0
       /\ screen' = Reference]_vars

\* @ref LLP 0041#b5 @invariant INV-UPDATES @source DERIVED
UpdatesExactlyOnce ==
  /\ Ids(requests) = Ids(submitted)
  /\ screen = value
  /\ screen = SelectSeq([i \in DOMAIN submitted |-> i], LAMBDA i: i \in acknowledged)
  /\ (rootPending = {} => screen = [i \in DOMAIN submitted |-> i])

\* @ref LLP 0041#b5 @invariant INV-UPDATES @source DERIVED
ReceiptsAdvance ==
  [][IF commits' = commits THEN acknowledged' = acknowledged
     ELSE acknowledged' = acknowledged \cup
          {i \in 1..(cut - 1) : submitted[i].lane \in selected}]_vars

\* @ref LLP 0041#b6 @source DERIVED
RefinesConcurrentUpdates ==
  P!Behavior((\E lane \in L!Classes : P!Dispatch(lane)) \/ P!Publication(cut, selected))
====
