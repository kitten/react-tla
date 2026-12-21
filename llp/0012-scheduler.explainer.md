# Scheduler tasks

**Type:** Explainer
**Status:** Active
**Systems:** Scheduler package and the schedule boundary

## Intent and status

Model the scheduler package's task queue and expose a public contract a
library can assume. The contract talks about tasks, expiration, delay, host
yield, continuation, and cancel. It does not mention a host tree. The
package model also discharges the four obligations in @ref LLP 0005#b5.
Sync flush stays with root scheduling. This leaf does not model lanes.

## Behaviour

<a id="b1"></a>
### B1: Order ready tasks by expiration

Priority chooses the timeout added to a task's start time. Immediate expires
at its start time, then user-blocking, normal, low, and idle. The ready heap
orders tasks by that expiration, and breaks ties by scheduling order.
It does not order them by a separate priority key. The earliest ready
task is the one that starts. A callback may schedule the other task.
Direct scheduling and cancellation use ids in `Ids`. A scheduling call
chooses one of the five named priorities. A change of the host yield
request takes a Boolean. These domains apply even when the caller
supplies its own action instead of using the contract's enumeration.

TLA tree/l0/scheduler/Scheduler.tla#TimeoutOrder
TLA tree/l0/scheduler/Scheduler.tla#EarliestRuns
TLA tree/l0/scheduler/SchedulerGeneratedCases.tla#TieOrder
TLA tree/l0/scheduler/SchedulerContractChecked.tla#StartsInTieOrder
TLA tree/l0/scheduler/SchedulerContractChecked.tla#CallerInputDomain
TLA tree/l0/scheduler/SchedulerLibrary.tla#AssumesEarliestExpiration
TLA tree/l0/scheduler/SchedulerContractRefinement.tla#Refines
TLA tree/l0/scheduler/SchedulerContractChecked.tla#WithinClockBound
TLA tree/l0/scheduler/SchedulerContractAt1.tla#ClockBound

<a id="b2"></a>
### B2: Keep a delayed task off the ready heap

A task with a positive delay waits until its start time. Until then it is
not started. When the clock reaches that start time, and no callback is in
progress, the task joins the ready heap under its original expiration.
Public scheduling accepts nonnegative integer delays on free tasks.
With explicit bounds, `MaxDelay` bounds only the delays enumerated in the checked
relation. The checked wrapper rejects `-1` and checks that a direct call
on a free task accepts `MaxDelay + 1`.

TLA tree/l0/scheduler/Scheduler.tla#DelayedWaits
TLA tree/l0/scheduler/SchedulerContractChecked.tla#DelayedTasksWait
TLA tree/l0/scheduler/SchedulerContractLongDelay.tla#LongDelaysWait
TLA tree/l0/scheduler/SchedulerContractChecked.tla#ScheduledDelayWithinBound
TLA tree/l0/scheduler/SchedulerContractChecked.tla#CallerDelayDomain

<a id="b3"></a>
### B3: Let expiration beat a host yield

The host may ask the scheduler to yield. A ready task that has not expired
does not start while that request stands. A ready task that has expired does
start. A callback already in progress is not given back to the host once the
task has expired.

TLA tree/l0/scheduler/Scheduler.tla#HostYieldSkipsUnexpired
TLA tree/l0/scheduler/Scheduler.tla#ExpiredDoesNotYield
TLA tree/l0/scheduler/SchedulerRefinement.tla#ExpiredStartsDespiteYield
TLA tree/l0/scheduler/SchedulerGeneratedCases.tla#ExpiryOverridesYield
TLA tree/l0/scheduler/SchedulerContractChecked.tla#ExpiredStartIsEnabled
TLA tree/l0/scheduler/SchedulerContractChecked.tla#ExpiredRunningCannotYield

<a id="b4"></a>
### B4: Keep expiration when a callback continues

If a callback returns another callback, the same task goes back on the ready
heap with the same expiration, and the turn ends before another task starts.
The public queue also preserves expiration when returning a running task
to ready on host yield.

The continuation fixture waits 6,000 ms before starting the low-priority
callback. Its original deadline is 10,000 ms. Normal work scheduled after
the callback expires at 11,000 ms, so the continuation runs first. Giving
the continuation a fresh timeout would move its deadline to 16,000 ms
and reverse the order. The model waits two ticks before starting the
callback, with corresponding deadlines of 4, 5 and 6.

TLA tree/l0/scheduler/Scheduler.tla#ContinuationKeepsExpiration
TLA tree/l0/scheduler/SchedulerContractChecked.tla#ContinuationPreservesExpiration

<a id="b5"></a>
### B5: Null a cancelled callback

Cancel clears the callback. The task is not started. The public contract
guarantees a client can clear the callback of any ready or delayed task.

TLA tree/l0/scheduler/Scheduler.tla#CancelledDoesNotRun
TLA tree/l0/scheduler/SchedulerLibrary.tla#AssumesCancel

<a id="b6"></a>
### B6: Leave the sync gate to the boundary

The package model exposes the task queue described by the schedule boundary.
An environment gate, the boundary's sync-pending flag, refuses `start` while
it is set. The flag is cleared only while no callback is in progress. The
flag is not a package field and it is not part of the public contract.
Clearing it is not the root flush.

TLA tree/l0/scheduler/Scheduler.tla#SyncBlocksStart
TLA tree/l0/scheduler/Scheduler.tla#FlushOnlyBetweenCallbacks

<a id="b7"></a>
### B7: Accept the recorded package traces

Each fixture is a sequence the package model can follow. The ids started
along that sequence are a prefix of the fixture's expected log. At the end
of each fixture the log must equal the entire expected log. This includes
the last fixture, where no reset forces equality. Dropping the second
callback from that fixture violates `LogPrefix` even when the first callback
ran as expected. A disabled scripted step before the final cursor fails
the deadlock check. The published mock replay checks its own exact log.

TLA tree/l0/scheduler/TraceScheduler.tla#LogPrefix

<a id="b8"></a>
### B8: Check generated mock turns against the queue

Enumerate words through length 4 over schedule, advance, yield, yield-now,
and cancel. Each schedule makes a fresh user-blocking task. The first two
ids are t2 and t1, so a tie distinguishes insertion order from slot order.
Advance moves mock time by 250 ms, one model tick and the user-blocking
timeout. It does not itself run a callback. Yield allows one callback before
requesting a stop, and yield-now requests a stop immediately. Expiration
overrides either stop. Compare the callback log after every symbol and after
the final unrestricted drain. Comparing only the concatenated log would
miss expired work postponed until that drain.

Cancel targets the last scheduled handle and is harmless after that handle
has finished or already been cancelled. A cancel before any schedule has no
handle and is invalid. Model-check those words against the executable queue
and require that none completes.

TLA tree/l0/scheduler/GeneratedSchedulerInput.tla#NoInvalidWordCompletes

## Sources

- B1, DERIVED (expiration order and the timeout scale).
  `Source packages/scheduler/src/forks/Scheduler.js:335@f732f2ad70f3`
  sets expiration from the priority's timeout.
  `Source packages/scheduler/src/forks/Scheduler.js:359@f732f2ad70f3`
  gives immediate work a timeout of -1, and
  `Source packages/scheduler/src/forks/Scheduler.js:380@f732f2ad70f3`
  adds that timeout to the start time. The checked numbers are the
  order-preserving scale decided in scheduler timeouts, not those millisecond values.
- B2, DERIVED. The same schedule callback parks a delayed task until its
  start time.
  `Source packages/scheduler/src/forks/Scheduler.js:397@f732f2ad70f3`
  keeps a delayed task off the ready heap, and
  `Source packages/scheduler/src/forks/Scheduler.js:411@f732f2ad70f3`
  orders a ready task by expiration.
- B3, COMMENTED.
  `Source packages/scheduler/src/forks/Scheduler.js:193@f732f2ad70f3`
  is the work loop, and
  `Source packages/scheduler/src/forks/Scheduler.js:459@f732f2ad70f3`
  is the host yield check. An unexpired task is not started while the host
  asks to yield. An expired task is.
- B4, COMMENTED.
  `Source packages/scheduler/src/forks/Scheduler.js:220@f732f2ad70f3`
  keeps the task and ends the turn when the callback continues.
- B5, DERIVED. Cancel clears the callback so the work loop does not call it.
  `Source packages/scheduler/src/forks/Scheduler.js:442@f732f2ad70f3`
  nulls that callback.
- B6, DERIVED. @ref LLP 0005#b5. The gate is the boundary's sync-pending flag.
- B7, DERIVED. The fixture logs are the package model's acceptance check.

- B8, DERIVED. Executable words use the public queue actions and the mock's
  user-blocking timeout and flush budgets.

## Invariants

INV-STARVE is scheduler integration and is prose-only here.
INV-ATOMIC is render and commit and is prose-only here.

- TLA tree/l0/scheduler/Scheduler.tla#TimeoutOrder
- TLA tree/l0/scheduler/Scheduler.tla#EarliestRuns
- TLA tree/l0/scheduler/Scheduler.tla#DelayedWaits
- TLA tree/l0/scheduler/Scheduler.tla#HostYieldSkipsUnexpired
- TLA tree/l0/scheduler/Scheduler.tla#ExpiredDoesNotYield
- TLA tree/l0/scheduler/SchedulerRefinement.tla#ExpiredStartsDespiteYield
- TLA tree/l0/scheduler/Scheduler.tla#ContinuationKeepsExpiration
- TLA tree/l0/scheduler/Scheduler.tla#CancelledDoesNotRun
- TLA tree/l0/scheduler/Scheduler.tla#SyncBlocksStart
- TLA tree/l0/scheduler/Scheduler.tla#FlushOnlyBetweenCallbacks
- TLA tree/l0/scheduler/TraceScheduler.tla#LogPrefix

## Model

`SchedulerContract.tla` is the public contract. A library imports it and
constrains its own steps with `Behavior(step)`, or calls `Schedule`, `Start`,
`Continue`, `Cancel`, `Tick`, `SetHostYield`, `YieldToHost`, and `Finish`.
The contract takes `MaxDelay` and the finite task identity set `Ids` as
constants. It does not impose a clock horizon on clients. The standalone
`SchedulerContractChecked` wrapper adds `MaxNow` to its own tick and checks
the bound. Its primary cfg explores clock 3, delays 0 through 1, and two
model-value task ids. Its alternate cfg explores three interchangeable tasks
at clock 1 with delay 0. That configuration rejects a mutant that
hardcodes the primary delay range of 0 through 1. `SchedulerContractAt1`
checks the wrapper at 1.

The standalone configurations permute task ids. The initial remembered id
is unconstrained within that set, and equal expirations break by scheduling
order, never by id. Scheduling compacts the live order ranks before
appending a task, so repeated reuse does not create an unbounded counter.
The library and package-refinement instances supply their own delay bounds and
name the two ids for their respective fixture and slot mappings. They do
not use the permutation.

Timeouts are an order-preserving scale: immediate 0, user-blocking 1, normal
3, low 4, idle 9. Normal's 3 matches the boundary's normal timeout, and
immediate's 0 is already expired at the start time. The contract has no sync
gate. The scale preserves priority ordering at a common start time.
Fixtures with different start times check their expiration order
explicitly against the mock's millisecond timeouts.

`scheduler.ts` is the package model, compiled to `Scheduler.tla`. Two tasks.
Three tasks at this clock passed four million states in a minute and was
still growing, so the checked bound is two. Decided scheduler timeouts: that bound,
with the abstract timeouts. The fixture replay uses the mock's real
timeouts.
The package clock is bounded at 3, and delay is 0 or 1.
Ready tasks are ordered by expiration, then scheduling order. Delayed tasks sit
aside until a tick while no callback is in progress. Cancel nulls the callback;
a later reap drops a nulled ready task. The sync-pending flag is only
the boundary gate.

The four boundary obligations hold on this model: no start while the gate is
closed, no host yield of an expired task, the task that starts is an
earliest ready task, and continuation keeps expiration. Delay, cancel, and
the three priorities outside the boundary's immediate/normal pair are package
behaviour. They are not a second copy of the boundary's two-task machine.
`SchedulerLibrary.tla` is a client of the contract. `SchedulerRefinement.tla`
adds the check that an expired ready task can still start while the host
yields. `TraceScheduler.tla` replays the fixture scripts.

`SchedulerContractRefinement.tla` checks the bounded package model's forward
projection into the public queue. It projects nulled tasks to free slots.
The separate enablement checks exercise caller delay and expired start
availability where forward refinement alone would permit fewer steps.

Clock time does not advance during a callback. The work loop promotes
delayed tasks after the callback returns.

A standalone delay-two check distinguishes reaching the start time from
merely ticking once. The primary maximum delay stays one.

## Rulings

R-021 records scheduling order for ties. R-022 records scheduling from
inside a callback. R-023 records why generated observations check each
turn separately.

## Verification and completion

Replay `fixtures.json` through `drive.mjs`. Check `Scheduler`,
`SchedulerRefinement`, `TraceScheduler`, `SchedulerLibrary`, and
`ScheduleBoundary` with TLC. The exhaustive package check is bounded to two
tasks and clock 3 so it finishes in seconds. `node node_modules/@0no-co/react-tla/tree/l0/scheduler/checks.mjs`
runs the mock replay and those TLC configs. The leaf does not render
through a host, so mutation and persistence record the same log.
`checking`, `rememberedId`, and `rememberedExpiration` belong to the
trace checker.

Grey-box replays the pinned scheduler mock in development and production.
Black-box replays scheduler 0.28.0, the production file when the React
mode is production.

The mock does not end a turn when a task continues.
The pinned package does at `Scheduler.js:220`. This leaf checks conformance
against the mock.

Generated words grade each mock directly against `SchedulerGenerated.tla`,
which drives `SchedulerContract`'s queue actions. Neither mock supplies the
expected result. `SchedulerGeneratedCases` fixes one tie and one expiry
observation independently of the queue implementation. Separate mutations
reverse the tie comparator and block expired starts under host yield.
Independent public-contract mutants promote delayed work on an early tick,
yield an expired running task, and refresh expiration on continuation.

The kit compares the observed log after each input, not the flattened
final log. A replay error fails the check and does not count as run.
The 330 invalid inputs are disabled by the model. The invalid-word check
rejects a model that treats a cancel without a handle as a no-op. Repeated
cancel and cancel after completion remain valid no-ops. The expired-yield
mutant runs its callback only during the final drain and fails this
segment check in both builds.

<!-- Ruling records -->

## R-021

MODEL-CORRECTION.

Equal expirations are ordered by the scheduling counter, not by the task
id. On the pinned mock and on scheduler 0.28.0, development and
production, scheduling `t2` then `t1` at normal priority and flushing
logs `t2,t1`. The contract and the model break the tie by an `order`
field on the existing task record.
`Source packages/scheduler/src/forks/SchedulerMock.js:385@f732f2ad70f3`
assigns the counter, and
`Source packages/scheduler/src/SchedulerMinHeap.js:91@f732f2ad70f3`
uses it to break ties.

## R-022

MODEL-CORRECTION.

A callback may schedule another task. On the pinned mock and on
scheduler 0.28.0, development and production, `t1`'s callback schedules
`t2` and the log is `t1,t2`. `Schedule` stays the same action and is
enabled while a task is running.
`Source packages/scheduler/src/forks/SchedulerMock.js:220@f732f2ad70f3`
invokes the running callback, and
`Source packages/scheduler/src/forks/SchedulerMock.js:342@f732f2ad70f3`
accepts scheduling from inside it.

## R-023

MODEL-CORRECTION.
Affected rules and checks are LLP 0012 B8, `SchedulerGeneratedCases.ExpiryOverridesYield`.

Generated main logs were compared with themselves. Before the correction,
advancing 5 ms never expired a generated task and the expired-task-yields
mutant passed all 186 admitted words. On the pinned development and
production mocks, `schedule / advance / yield-now` now runs its callback
in the third segment at its 250 ms deadline. The mutant emits it only
during the final flush. The strict check matches each segment against the
scheduler model. See LLP 0012.
