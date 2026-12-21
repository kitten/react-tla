# Lanes, Scheduler, and work loop

**Type:** Explainer
**Status:** Active
**Systems:** React reconciler and Scheduler

## Intent and status

This fixed-root L1 composition checks INV-STARVE (grey-box lanes). It models
runnable finite CPU work with sync, transition and idle representatives.
Sync represents work serviced by the root's synchronous flush.
The transition gives the expiration-dependent path. Idle gives the
non-expiring path. This is not a bound on React's lane count or a proof for
every internal lane mask. Hydration, prerendering, multi-root task ordering,
entanglement and asynchronous commit are not modeled here. R-075 covers the
necessary qualification for work that remains suspended.

## Behaviour

### B1: A queued request remains pending until its publication

A submission appends an identifiable request and marks its lane pending.
The root selects sync before transition before idle in this fixture.
Expiration does not reorder that selection. The root may replace a
queued callback on preemption. A continuation uses the same Scheduler
task. A yield neither consumes the lane nor acknowledges a request.
Admission freezes the selected lane and submission prefix.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Handoff

### B2: Lane expiration is separate from the Scheduler task timeout

A scheduling scan assigns a deadline to eligible expiring work that has
none, preserves it across preemption, and marks it expired on a later
scan at or after the deadline. Completion clears the deadlines and
expired bits of lanes that are no longer pending. Idle gets no lane
deadline. A chosen expired render outside prerendering is not time-sliced.
Scheduler separately determines whether its ready task may start under a
host yield request. A timed-out Scheduler task can also force a sync
render on this pin. The model conservatively leaves that additional
route to completion out, so it cannot be used to prove lane progress.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Expiry

### B3: Child transitions agree on the publication boundary

The Scheduler starts and completes or continues the callback. A
completed render admits the selected prefix to the render/commit
contract. Mutation publishes the whole ticket and the concurrent-updates
receipts in one step. Only then does lane selection remove the published
lane from pending. Layout closes the window. The lane child projects
selection at publication rather than at the start of an abortable render.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Children
TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Atomic

### B4: Libraries can reason about requests and receipts

The public safety contract accepts caller-supplied kinds and monotonically
acknowledges only previously offered, uncommitted identities. Private
clock, Scheduler and work-loop steps stutter under this projection.
The public `Progress(kind)` operator states the conditional guarantee's
conclusion without exposing lane masks, clock units or task IDs.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#RefinesPublic

<a id="b5"></a>
### B5: Runnable work on an expiring lane eventually commits

Under weak fairness of root task service and finitely many new updates,
every pending update on an expiring lane eventually commits, provided
the clock advances to outstanding deadlines and the work is runnable
and can complete (R-075). Fairness applies to the service action, which
includes yielding, not to a nondeterministic choice to complete rather
than yield. Clock adequacy is separate from task fairness. The model
uses strong fairness for discrete clock ticks because the clock action
is available between callbacks, not inside the modeled Scheduler turn.

After the last arrival there are only finitely many higher-priority
requests. Sync work completes without yielding. In a deferred turn that
keeps yielding, the task continues, time reaches the lane deadline, and
a scheduling scan marks the lane expired. The next fair service cannot
yield that render. Mutation consumes the frozen prefix. Pending is
exactly the set of kinds with missing receipts, so clearing a lane
implies that all its previously pending identities were acknowledged.
Inside the offer bound the driver must preserve each admissible request
and cancellation choice. The host can toggle yield, a relevant deadline
can advance, and each eligible callback, yield, capture, mutation and
layout must be possible through both service and the driver. Each witness
must reach its target. A replacement frees the callback, a scheduled
task has the priority of the pending work, a start enters running and
a yield requeues the task. Mutation frees a running callback and layout
reopens the idle window. This checks
the fairness premises even if a missing turn would exclude every stalled
suffix.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#LanesSchedulerWorkLoopEnabled


TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Starve

### B6: Non-expiring work makes progress conditionally

The same finite-arrival, runnable-work and service assumptions apply.
If higher-priority work ceases to be pending and the host eventually
permits uninterrupted work, a pending idle update commits. The checked
sufficient condition is eventual sustained permission from the host.
There is no lane-expiration guarantee for idle, retries without
expiration enabled, or other non-expiring classes.

TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#IdleProgress

### B7: Replay visible receipts and distinguish the two clocks

Replay dispatch and observed host publication through the public
contract. Each view must match the receipts at that boundary. Short
transition and aged idle controls yield, then commit on drain. The old
task case expires both the lane and the Scheduler task. In the fresh
task case a continuous update at 4,000 ms commits and leaves a replacement
task for the transition. At 6,000 ms a sync update triggers the scan.
Trying to yield after one render still publishes the expired transition,
even though the Scheduler does not force sync. Only the pin reads
internal masks and `forceSync`. A blocked transition keeps the old host
screen across drains until its wakeable resolves. The built-in driver
checks the change in Scheduler time on every advance. The kit checks
each start-to-view window in request order, including empty render logs.
The blocked counter renders on the first drain and again after resolution,
with no render on intervening drains.

TLA tree/l1/lanes-scheduler-work-loop/TraceStarvation.tla#NeverAccepted

## Sources

- B1, B3 and B4 are DERIVED from LLP 0011, LLP 0012, LLP 0040 and LLP 0041.
- B2, B5 and B6 are DERIVED from
  `Source packages/react-reconciler/src/ReactFiberLane.js:471@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberLane.js:535@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:367@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:560@f732f2ad70f3`, and
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1120@f732f2ad70f3`.
- B7 is DERIVED from the same source and
  `Test ReactExpiration-test.js "prevents starvation by sync updates by disabling time slicing if too much time has elapsed"`.
  The suspension control follows
  `Source packages/react-reconciler/src/ReactFiberLane.js:872@f732f2ad70f3`.

## Boundary contract

| Field | Owner | Readers and window | Writers and clearers |
|---|---|---|---|
| `deadline`, `expired` | Root lane-aging boundary | Scheduling scan reads pending lanes and the Scheduler clock. The selected render reads the expired set. | `Scan` initializes missing deadlines, retains live ages, and marks elapsed deadlines. Publication calls it with the remaining lanes to clear completed work. |
| `batch.lane`, `batch.cut` | Work-loop admission boundary | Ticket construction, lane completion and receipt publication use the same selection during the mutation window. | `Capture` writes once at admission. `Release` clears at mutation. Yield happens before capture. |
| `pending`, `selected` | Lane selection | Scheduler scheduling and work-loop selection read pending. | Request adds pending work. Selection records and removes only the published class. |
| `task`, `now`, `hostYield` | Scheduler | The boundary reads time during scans, and the work loop reads callback availability and host pressure. | The Scheduler child alone schedules, cancels, ticks, starts, continues and finishes. |
| `submitted`, `receipts`, `acknowledged` | Concurrent updates | Admission uses the journal to build the ticket. Mutation uses the capture to publish receipts. | Dispatch appends. Publication adds receipts and updates the acknowledged view. Neither deletes a request or receipt. |
| `ticket`, `window`, `screen` | Render/commit | Admission checks the window. Mutation consumes the ticket. External readers see the screen. | Begin arms, mutation publishes, layout closes. |

Discharge is non-circular. Request and dispatch align the journal and lane
set independently of render. The Scheduler supplies a runnable callback
and a clock, not a commit promise. The scan computes expiration without
assuming publication, and admission derives a ticket from the selected
prefix without assuming receipts. Mutation establishes both the screen
and the receipts using that prefix, then clears only the completed lane.

## Invariants

- INV-ATOMIC — TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Atomic
- INV-STARVE — TLA tree/l1/lanes-scheduler-work-loop/LanesSchedulerWorkLoop.tla#Starve

## Model

`tree/l1/lanes-scheduler-work-loop/` uses four unchanged public children.
The root-scheduling leaf has no lane age or clock and is not needed in this
fixed-root abstraction. This node does not model root-list traversal.
The primary config checks two offers and a two-tick age window. The
alternate checks three offers and a four-tick window. Both use one
Scheduler task identity and enumerate only zero delay. The checker
state constraint prunes excess offers. No imported or caller action
has an exploration budget. Finite offers is
also explicit in the temporal formula. `TraceStarvation` uses
`NeverAccepted` as a reachability marker. The replay runner requires
that marker to fail after the last observation. A disabled offer or an
unmatched receipt view prevents reaching the marker. These finite
witnesses exercise the public safety projection. The composition's
temporal checks cover liveness.

## Rulings

R-075 qualifies the literal catalogue statement for a transition that
remains suspended. The ruling adds no gate allowance.

## Verification and completion

1. Verify the lane, Scheduler, concurrent-updates and render/commit child refinements.
2. Check journal/capture agreement, deadline/yield behavior and child transitions.
3. Check projection to the public offer/receipt contract.
4. Run `react-tla check --only LanesSchedulerWorkLoop --only LanesSchedulerWorkLoop.alt`
   with Java TLC 2.19 for INV-ATOMIC, INV-STARVE and the conditional idle guarantee.
5. Import only the four child contracts, not their full models.

The source anchors above name the revision used to derive the model.
Current grey-box replay uses [react.sha](../react.sha). Black-box replay
uses React 19.3.1, react-reconciler 0.34.0 and scheduler 0.28.0. Both
sources run development and production in mutation and persistence modes.

<!-- Ruling records -->

## R-075

INTENDED. The literal INV-STARVE antecedent of
weak Scheduler task fairness and finitely many new updates is not
sufficient for a pending update on an expiring lane. In
`lanes-scheduler-work-loop/blocked-until-ping`, a transition suspends on a
wakeable while the previously revealed screen stays visible. Advancing
10,000 ms and draining twice leaves that screen unchanged. On
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, its lane is still pending and
suspended, without an expired bit or another runnable render. A wakeable
with no resolution can remain in that state indefinitely without
violating weak task fairness. The same fixture then resolves the
wakeable and the update publishes on drain, ruling out a lost update.
The visible behavior holds on 19.3.1 and on the pin in both builds and
hosts. `Source packages/react-reconciler/src/ReactFiberLane.js:872@f732f2ad70f3`
clears the suspended lane's deadline, and
`Source packages/react-reconciler/src/ReactFiberLane.js:535@f732f2ad70f3`
does not reassign it while the lane is suspended and unpinged.
LLP 0046 B5 scopes the progress claim to runnable, completable work and
makes the advancing-clock premise explicit. No gate
allowance.
