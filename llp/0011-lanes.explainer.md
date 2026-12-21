# Lane selection

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler, root lanes

## Intent and status

Choose the lanes for one root. The public contract is the class rule in
@ref LLP 0005#b4 and the inclusion rule in @ref LLP 0005#b3. This leaf
keeps the pending, suspended, pinged, expired and entangled sets, and the
transition-lane counter. Internal refinements use `LaneSelection` for abstract
requests and selections, and `ClassInclusion` to translate the selected
classes into queue eligibility. For an audited consumer use
`UpdateQueueClassSelection` and its caller-supplied class choices
under [LLP 0445 B2](0445-transition-schedule.explainer.md#b2).

## Behaviour

<a id="b1"></a>
### B1: Sync work is the root when it is pending

The sync update lanes are selected before any transition lane. In this
model the sync class stands for that group. A pending sync class is the
root, and a deferred class is not.

TLA tree/l0/lanes/Lanes.tla#syncBeforeDeferred

<a id="b2"></a>
### B2: One deferred class is the root

When no sync class is pending, the model chooses the highest eligible
transition lane as its single root. B4 defines model eligibility. Only
the root and its supplied entangled classes are removed from the model's
pending set. An independent transition lane stays pending until its own
selection.

TLA tree/l0/lanes/Lanes.tla#oneDeferredClass

<a id="b3"></a>
### B3: A later transition can be that class

The transition counter cycles. After it wraps, a new claim receives the
highest transition lane again. If an older claim still occupies a lower
lane, the newer claim is the root. The older lane stays pending only
if it is not entangled with that root.
The exhaustive model uses two deferred lanes and the same wrap. The
ten-position counter is the fixture `wrap-ten-lane-counter`.

TLA tree/l0/lanes/Lanes.tla#laterDeferredCanWin

<a id="b4"></a>
### B4: A suspended lane waits for a ping

A pending lane is eligible in the model when it is unsuspended or pinged.
At the pin, `getNextLanes` first searches the unsuspended pending non-idle
lanes, then searches pinged lanes if that set is empty. Thus a higher
pinged transition competing with a lower unsuspended transition can win
in the symbolic model while React prefers the fresh lane. The suspended
fixture observes one transition resuming after a ping. The leaf gives
sync unconditional eligibility when pending. Suspended sync belongs
with suspense (scheduler integration).

TLA tree/l0/lanes/Lanes.tla#suspendedNeedsPing

<a id="b5"></a>
### B5: Inclusion is the class of a chosen lane

A lane is included exactly when it is a subset of the chosen lane set.
Under the lane-to-class map, that is membership of its class in the
selected classes. The queue consumes that class set through
@ref LLP 0005#b3. This leaf does not restate which request ids the
queue applies.

TLA tree/l0/lanes/Lanes.tla#classOfLaneAgrees

<a id="b6"></a>
### B6: Entanglement is an extra set

The chosen classes are the one root class plus an entangled set supplied
to the selection. The entangled lanes are not a second root, and this
leaf does not decide which lanes become entangled. The work loop's
effective set stays outside this module.

TLA tree/l0/lanes/Lanes.tla#entanglementKeepsRoot

<a id="b7"></a>
### B7: Expiration does not change the root class

A lane may be recorded as expired. The root is still the class selected
from pending, suspended and pinged lanes. Expiration does not promote a
transition lane to sync, and this rule is not a proof that the lane
commits.

TLA tree/l0/lanes/Lanes.tla#expiredDoesNotChangeRoot

<a id="b8"></a>
### B8: Traces of the selection sequences are explained

The trace records claims, suspension, pings, expiration and the chosen
root. Each step must match the model's pending set exactly. A choice can
remove extra classes only from the root lane's observed pre-render
entanglements, not merely because those classes disappeared from pending.
The input check rejects a request with no newly pending lane. For the
stalled-counter control the direct projection still records an empty
transition claim. It cannot match a model claim.

The fixtures cover one transition, sync ahead of an older transition,
two independent transition queues rendered separately, a wrapped claim
chosen as the root of an entangled render, a suspended lane until it is
pinged, and an expired lane still chosen as itself. The last sequence
does not discharge INV-STARVE.

TLA tree/l0/lanes/TraceLanes.tla#WellTyped
TLA tree/l0/lanes/TraceLanes.tla#NeverAccepted

<a id="b9"></a>
### B9: The algorithm refines the class contract

The check maps the algorithm's initial state and each step to the
`pending` and `selected` variables of @ref LLP 0005#b4. Projected steps
are requests, selections, or stutters. A selection removes the root
and supplied entangled classes from pending. The public action admits
any pending deferred root when sync is absent, so this forward check
establishes compatibility with the public action. B1–B7 supply the
algorithm-specific checks. B8 checks particular runtime projections.

TLA tree/l0/lanes/LanesRefinement.tla#RefinesLaneSelection

## Sources

- B1, COMMENTED. `Source packages/react-reconciler/src/ReactFiberLane.js:177@f732f2ad70f3`
  returns the sync update lanes before the transition cases.
  `Source packages/react-reconciler/src/ReactFiberLane.js:43@f732f2ad70f3`
  is the sync and transition masks. The sync class stands for the sync
  update group.
- B2, COMMENTED. `Source packages/react-reconciler/src/ReactFiberLane.js:199@f732f2ad70f3`
  returns one transition lane. `Source packages/react-reconciler/src/ReactFiberLane.js:243@f732f2ad70f3`
  uses that set as the next lanes.
- B3, COMMENTED (the cycle) and DERIVED (a later claim can win).
  `Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`
  cycles the ten transition lanes. The highest of those lanes is the one
  class from B2, so a wrapped claim outranks an older lower lane.
- B4, COMMENTED. `Source packages/react-reconciler/src/ReactFiberLane.js:243@f732f2ad70f3`
  skips suspended lanes and then considers pinged lanes.
- B5, COMMENTED. `Source packages/react-reconciler/src/ReactFiberLane.js:782@f732f2ad70f3`
  is the subset test. `Source packages/react-reconciler/src/ReactFiberHooks.js:1380@f732f2ad70f3`
  is the queue's use of that test after a lane is read as a class.
- B6, DERIVED. Entanglement is added to the root class.
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2232@f732f2ad70f3`
  is the work loop's effective set, which this leaf does not choose.
- B7, DERIVED. `Source packages/react-reconciler/src/ReactFiberLane.js:243@f732f2ad70f3`
  chooses lanes without consulting an expired set. INV-STARVE is scheduler integration.
- B8, DERIVED (the trace is accepted by the model). The counter position
  in the wrap fixture is the cycle in
  `Source packages/react-reconciler/src/ReactFiberLane.js:720@f732f2ad70f3`.
- B9, DERIVED. The class contract is @ref LLP 0005#b4.

## Invariants

INV-STARVE is scheduler integration and is prose-only here. An expired lane is state in
B7, not a proof that the lane commits.

## Model

`LaneSelection.tla` is the public selection contract. Decided explicit configuration: the
configuration supplies the sync identity and deferred identity set, whose
size must equal `DeferredClassCount`. The primary check keeps `sync`,
`d1` and `d2` as model values with `DeferredClassCount = 2`. The alternate
check adds `d3` with `DeferredClassCount = 3` and also checks
`PendingRootCanBeSelected`, which requires each eligible root to have a
selection with no entanglement.
`ClassInclusion.tla` is the public inclusion contract.
`lanes.ts` is the algorithm: at most four requests, counting sync and
transition claims together, and three symbolic lanes, `sync`, `d1`
and `d2`. `d1` is the higher transition lane. The
counter alternates `d1`, `d2`, then `d1` in the two-class model.
The ten-lane runtime wrap is observed by a separate fixture. A third
deferred lane pending at once would not map onto the two-deferred-class
refinement. Words such as `mark/mark/mark` and `suspend/mark/suspend` hold
three transition lanes pending, so they stay outside the model. `mark/mark/select/mark`
does not: select finishes the earlier lanes and the next claim reuses a
class.

Pending, suspended, pinged, expired and entangled are sets of those
lanes. Sync is not placed in the suspended set. Choosing a root removes
that class and any supplied entangled classes from pending. The model
does not compute the work loop's entanglement policy. Prewarm and an in-progress render's
interruption are not this leaf.

`LanesRefinement.tla` instances `LaneSelection` on `pending` and
`selected`, using the algorithm's string identities and two deferred
classes. `TraceLanes.tla` checks one observed sequence. The driver
seeks the real ten-position counter, then claims, suspends, pings, arms
expiration and renders. Warm-up seeks are not part of the model trace.

## Rulings

[R-012](0011-lanes.explainer.md#r-012) records the matcher correction
found with a drop-pending mutant. A sync-only render made an independent
deferred lane disappear in the mutant. The old matcher accepted the loss
by inferring entanglement from the disappearance. B8 now requires
pre-render entanglement evidence.

R-011 is a model correction, not an exception. On the pinned build,
`wrap-ten-lane-counter` and `expired-not-starvation` each select one
root and clear both pending lanes from an entangled hook queue.
`independent-deferred-stays-pending` uses two hook queues and samples
pending after the first render, before draining the other lane. It runs
in a fresh adapter process with no counter seek.
B7 does not qualify INV-STARVE.

## Verification and completion

Run TLC on `LaneSelection.cfg`, `LaneSelection.alt.cfg`, `Lanes.cfg` and
`LanesRefinement.cfg`. Run `node node_modules/@0no-co/react-tla/tree/l0/lanes/checks.mjs` for the
committed traces. The host projections must also match the fixture
traces. Each non-invariant
property has a mutant in `lanes.mutants.mjs`.

Host conformance reads
lane masks on the fiber root. A mask must be an integer from zero
through `2^31 - 1` before bit extraction, matching `TotalLanes` in
`Source packages/react-reconciler/src/ReactFiberLane.js:38@f732f2ad70f3`.
That is grey-box only, on the pinned
build, in development and production, on both hosts. A lane mask is not
a public API, so React 19.3.1 is not checked.

Generated words use the
alphabet mark, ping, suspend, expire, and select, through length 4.
A driver failure fails the gate and is not counted as an invalid word.
The generator has no excluded inputs. Every in-bound word is checked by
the lane model, including stutter. The witness consumes one projected
step per cursor advance from zero. An empty projection ends at zero. A word is outside only if the trace
requires more simultaneous deferred classes than `DeferredClassCount`
in `LaneSelection.cfg`. Other projection errors fail the gate. A render-start whose transition lane this
root never claimed is the previous case's flush, not a third class and
not a bit outside sync, `d1`, and `d2`. A word of only ping, expire, and
select has no model action. Its empty projection is a stutter.
Before projection the kit checks the initial drain and each requested
host observation in order, including the seek position and the first
transition claim after it. A sync claim must set the sync bit, including
the sync request injected by select after mark. Each nonempty transition
claim must identify one of the ten transition bits. In either case the
bit must be pending in the claim snapshot. Suspend must also show that
bit in the following suspension snapshot.
A clock step must advance 5000 ms. Each snapshot includes all five root
masks. A render also supplies its prior pending set and the entanglements
for all 31 lanes. Missing inputs cannot count as stutter. The pinned generator reports 121 stutters
and 114 words outside the two-class bound on each host and build.
A later claim clears suspension on the
host, and that eligibility is a ping. The generator seeks the transition
counter to `(index * 3) % 10` before the word.

The stalled-counter plant
is checked separately with `independent-deferred-stays-pending`. Both
replays complete. The pin claims two different lanes; the plant's
second request produces no new pending bit and the model rejects that
observation. A driver or seek failure is not mutant evidence.

<!-- Ruling records -->

## R-011

MODEL-CORRECTION.

On the pinned build, development, one render of an entangled hook queue
clears every lane in that queue. `wrap-ten-lane-counter` renders lane 256
and `pendingLanes` falls from 131328 to 0. `expired-not-starvation`
renders lane 256 and `pendingLanes` falls from 768 to 0. The older lane
does not stay pending. `choose` removes the root and the entangled set.
A sync update and an older transition on separate renders still leave the
transition pending until its own render (`sync-ahead-of-older-transition`,
render lanes 2 then 256).

## R-012

MODEL-CORRECTION.
Affected rules and checks are LLP 0011 B8, `TraceLanes.NeverAccepted`.

The trace checker could infer an arbitrary entangled set from disappeared
work. On pinned development and production an earlier deferred update
is still pending after a sync-only render, then renders on its own.
The drop-pending mutant suppresses that render and the old checker
accepted its trace. The corrected trace checks the observed effective
classes against the pending set after each choice. This keeps the
entangled cases in R-011 without using entanglement to explain lost work.
See LLP 0011 and `sync-ahead-of-older-transition`.
