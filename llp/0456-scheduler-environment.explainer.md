# Root selection, interruption and fair Scheduler service

**Type:** Explainer
**Status:** Active
**Systems:** Consumer scheduling, concurrent hook queues and host turns

## Intent and status

Safety and progress have different premises. B1 through B3 check safety
of observed choices and transfers. B4 checks eventual service for a
retained request. A passing finite word supplies no fairness evidence.

Load `@0no-co/react-tla/environments/scheduler.tla` and use
`E == INSTANCE SchedulerEnvironment`. Declare each applicable premise ID
in the public audit and justify it for the checked schedule. An audit
declaration records a caller obligation. The checker still needs the
actual guards, inputs and temporal assumptions.

## Behaviour

<a id="b1"></a>
### B1: Reserve a class and transfer calls without loss

`RootChoice(pending, root, linked, selected)` requires
`schedulerRootInputs`. At one available root, supply the complete set
of eligible outstanding classes at reservation, a single root class,
the explicitly linked deferred classes and the observed selection.
Use the string `"sync"` and distinct strings for deferred classes.
Sync wins when present and runs alone. Otherwise any pending class
can lead. Each link must be another pending class. The selection
contains exactly the leader and the links. For example,
`E!RootChoice({"d","linked"}, "d", {"linked"}, {"d","linked"})`
accepts a linked pair. B3 separately chooses a root among roots.

`Transfer(submitted, before, after, step)` requires `schedulerLedger`.
Supply every call in submission order for one mounted hook, with
unique IDs, no intervening dispatch and no eager omissions. Both
snapshots have sequence fields `durable`, `shared` and `staged`.
Their concatenation in that order must give the ledger. A
`"transfer"` appends the nonempty staging list to shared pending and
clears staging. A `"read"` with staging empty appends shared pending
to durable history and clears shared pending. The durable history is
logical and survives abandoning the attempt.

TLA tree/l0/scheduler/SchedulerEnvironmentCheck.tla#Reservations
TLA tree/l0/scheduler/SchedulerEnvironmentCheck.tla#Transfers

<a id="b2"></a>
### B2: Resolve a yielded ticket at the observed interruption point

`Preemption(stage, deferred, urgent, canceled, commits)` requires
`schedulerCut` and `schedulerCancellation`. The first premise fixes
one reducer appending strictly increasing integer IDs, an empty
initial screen, one deferred batch of one or two calls and exactly
one later sync call. Observe a yield after the hook read, before
publication. Supply the stage of the urgent dispatch. Silence between
frames alone cannot identify the stage. Record each commit as
`[owner |-> ticket, cut |-> boundary, ids |-> shown]` with a one-based
exclusive submission position, the attempt ordinal starting at 1 and
all visible IDs. The second premise requires the complete set of
canceled attempts and fresh ordinals for replacement attempts.
A canceled attempt loses publication rights and retains its calls.

| Stage | Canceled | Owners | First cut, final cut | Shown after each commit, deferred IDs 1 and 2 |
| --- | --- | --- | --- | --- |
| `"paused"` before seal | {1} | 2, 3 | 4, 4 | 3 then 123 |
| `"sealed"` at host prepare | {} | 1, 2 | 3, 4 | 12 then 123 |
| `"commit"` at publication | {} | 1, 2 | 3, 4 | 12 then 123 |

The post-seal cases keep the captured cut. In the paused case the
replacement first serves sync, then rebases the earlier calls.
A matching drained value alone cannot establish this ordering.

TLA tree/l0/scheduler/SchedulerEnvironmentCheck.tla#Interruptions

<a id="b3"></a>
### B3: Check callback eligibility and the root receiving the next turn

`TaskStart(tasks, now, syncPending, hostYield, canceled, id)` and
`Continuation(before, after, canceled)` require `schedulerClock` and
`schedulerCancellation`. Supply the complete queue between callbacks.
Each task has fields `id`, `order`, `start` and `expiration`. The
timestamps share a monotone clock. Task IDs and insertion ordinals
are unique. Record all explicit cancellations by ID, retaining the
identity of a live continuation. A delayed or canceled task cannot
start. A pending sync flush blocks callback start. Otherwise choose
minimum expiration then oldest insertion. Host pressure blocks
unexpired starts. A continuation retains all four fields, even when
the callback returned it after expiration.

`RootTurn(order, sync, callbacks, canceled, now, hostYield, chosen)`
also requires `schedulerRootInputs`. Supply the root list in actual
schedule order, eligible sync roots and tracked callbacks with the
additional field `root`. Use a clean walk with one live callback per
scheduled deferred root, no passive deferral, detached work, gestures,
suspension or reentrant dispatch. For this walk the first sync root
on the list runs ahead of any callback. Otherwise the task-start rule
selects a root. The two-root checks use list order 2, 1, equal clocks
and equal task priority. With two sync updates both run on the walk
in that order. With sync only on root 1 it runs first, then root 2
by callback. Tied transitions run 2 then 1. After both callbacks
are queued, adding sync on root 2 replaces its callback. The walk
runs 2 and the later callbacks run 1 then 2.

TLA tree/l0/scheduler/SchedulerProgress.tla#TaskOrder

<a id="b4"></a>
### B4: Check eventual completion independently of safety

Conjoin `E!FairService(vars, scheduler, host)` to the specification
under `schedulerWeakFairness`. Use the full variable tuple and the
two service actions. Check `E!Progress(pending, delivered, drained)`
as a temporal property per retained identity. From each pending
state, delivery and the completion receipt must each eventually
hold. Removing work from the queue supplies no receipt by itself.

All six premises below apply to `Progress`. Neither public profile
needs strong fairness. Under the clock profile both tick and wake
delivery remain enabled until serviced. The separate
[intermittent clock in LLP 0046 B5](0046-lanes-scheduler-work-loop.explainer.md#b5-runnable-work-on-an-expiring-lane-eventually-commits)
uses strong fairness specifically for ticks between callbacks.

| Premise | Interruption profile | Scheduler profile |
| --- | --- | --- |
| `schedulerWeakFairness` | Weak fairness for reservations and for the other host steps | Weak fairness for scheduler starts and host service, including sync |
| `schedulerClock` | Immediate turns, no timer gate | Weakly fair ticks reach the start and expiration bounds even under pressure |
| `schedulerCancellation` | Abandoning an attempt retains the calls for another reservation | Exclude the canceled callback. Retain all other tasks including the continuation |
| `schedulerFiniteArrivals` | Only the supplied batch and sync call | The stream of higher-priority arrivals eventually closes |
| `schedulerDelivery` | The serviced transfer and hook read put the request into durable history | Weakly fair wake delivery once settled |
| `schedulerSettlement` | Runnable pure appends with one yield and no unresolved blocker | Eventual stable settlement and finite callbacks with at most one continuation |

TLA tree/l0/scheduler/SchedulerEnvironmentCheck.tla#PublicationProgress
The bounded driver must offer arrival and closure while eligible,
settlement, delivery, clock ticks up to the horizon, each scheduler
start permitted by the ordered queue, and host service. Fairness of a
named turn alone could exclude every execution waiting for a missing
driver branch. Each witness must reach its intended outcome. In
particular arrivals set sync, closure disables arrivals and settlement
unblocks delivery. Leaving settlement unchanged once admitted a
24-state prefix while the eventual settlement premise excluded every
execution. Removing the clock used to leave 48 passing states.

TLA tree/l0/scheduler/SchedulerProgress.tla#SchedulerProgressEnabled

TLA tree/l0/scheduler/SchedulerProgress.tla#FairCompletion

## Sources

- [Concurrent updates](0041-concurrent-updates.explainer.md) and
  [captured cuts](0449-action-queue.explainer.md#b2) supply the queue
  witness. See `Source packages/react-reconciler/src/ReactFiberLane.js:243@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberConcurrentUpdates.js:90@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:1304@f732f2ad70f3`.
- [Root scheduling](0013-root-schedule.explainer.md#b3) and
  [Scheduler tasks](0012-scheduler.explainer.md#b1) give the ordering
  and replacement rules. See `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:412@f732f2ad70f3`,
  `Source packages/scheduler/src/forks/Scheduler.js:193@f732f2ad70f3`
  and `Source packages/scheduler/src/forks/Scheduler.js:220@f732f2ad70f3`.
- [R-075](0046-lanes-scheduler-work-loop.explainer.md#r-075) explains
  the unresolved wakeable counterexample.

## Boundary contract

The caller supplies the ordered dispatch ledger, root order,
reservations, cancellation inputs, clock, wake and settlement. The
hook reader advances the durable history. The host records publication
and completion independently of queue removal. The public predicates
check the corresponding observations. No ordering across independent
application resources or general cross-root atomicity follows.

## Invariants

Reservations, transfers, interruption receipts and task order are
safety properties. Publication and task completion are conditional
liveness properties. Neither gives an elapsed-time bound.

## Model

`SchedulerEnvironmentCheck` checks the queue prefix of `QueueSearch`
at both widths and all three interruption points. Its primary and
alternate profiles reach 46 and 49 distinct states.
`SchedulerProgress` checks three retained tasks and one cancellation
with expiry at ticks 0 through 2. The alternate delays task 4 until
tick 1. Higher-priority arrivals may repeat before closure and the
host may request yield throughout. These profiles reach 174 and 216
distinct states. Task 2 returns one continuation.

## Rulings

[R-391](#r-391) records the bounded observations and failed controls.

## Verification and completion

Run `react-tla check --only SchedulerEnvironmentCheck --only SchedulerEnvironmentCheck.alt --only SchedulerProgress --only SchedulerProgress.alt`.
In a source checkout run `pnpm exec vitest run tree/l0/scheduler/service.test.mjs`.
An installed consumer can replay the release with
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/scheduler/observe-service.mjs release production`.
Use `development` in both places for that mode.

## R-391

INTENDED under the stated scheduler premises. The [pin](../react.sha) and React 19.3.1 in
development and production each witness six queue interruptions,
four two-root schedules and two mock task words. The mutation host
records rendered attempt ordinals, published reducer IDs and layout
order. Staging, class labels and root callback ages are projections
of the supplied scripts. The separate mock words observe callback
IDs, start and expiry times, timeout flags and continuation order.
Each replay rejects thirteen corrupted words. An initial consumer
audit rejected the new root-turn relation before its registration.
That was a mistake in the public inventory. The audit now checks
the three premises for this relation.

The four profiles caught 23 mutants. Wrong task or root order,
lost transfers and stale publications are CALLER-CONTRACT-BREACH controls.
Omitting a fairness, clock, arrival, delivery, cancellation or
settlement premise permits a stalled or lost request. Those temporal
counterexamples are INTENDED and receive no gate allowance.
