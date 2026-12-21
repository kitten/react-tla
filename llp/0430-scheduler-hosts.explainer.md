# Scheduler host selection and mock controls

**Type:** Explainer
**Status:** Active
**Systems:** Scheduler postTask, native and mock entries

## Intent and status

Check the alternate Scheduler entries at the boundary where a host
accepts callbacks or a test explicitly advances work.
The fixtures compare `bd1b10d8245dafb4aa78bd459ea546464fd0faa0`
and React 19.3.1 in development and production.

## Behaviour

<a id="b1"></a>
### B1: Post at the mapped priority and reuse the signal

Immediate and user-blocking callbacks post at user-blocking. Normal
and low post at user-visible. Idle posts in the background. The first
post carries delay 9. A continuation uses scheduler yield if available,
otherwise another post. It retains the signal and priority without
repeating the delay. The callback sees timeout false and a yield
threshold five clock units after entry. Cancellation aborts the signal.
A thrown callback is rethrown by a separate timer.

TLA tree/l0/package-helpers/PostTask.tla#PostContinuation

<a id="b2"></a>
### B2: Select the native binding at load

With `nativeRuntimeScheduler` installed, the native entry uses that
host's priorities, schedule, cancel, clock, yield and paint functions.
Without the binding, its JavaScript fallback uses priorities 1 through 5.
In both fixtures cancelling the first callback leaves only the second
to run. Next, runWithPriority, wrapCallback and forceFrameRate throw
the unsupported-operation error in both configurations.

TLA tree/l0/package-helpers/NativeScheduler.tla#NativeBinding

<a id="b3"></a>
### B3: Stop mock work at explicit boundaries

A one-yield flush logs one item and leaves work pending. Flushing
until paint runs its continuation through a paint request. Disabling
yield values suppresses both an attempted log and a clock advance.
An expired-only flush then produces nothing. Advance eight units and
flush expired work to run the delayed immediate callback. A full
unchecked flush runs the remaining normal task. Checked flush rejects
an uncleared log. After clearing it, reset restores zero time and no
pending work in this drained queue.

TLA tree/l0/package-helpers/MockControls.tla#FlushControls

## Sources

- OBSERVED B1, `Source packages/scheduler/src/forks/SchedulerPostTask.js:61@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerPostTask.js:74@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerPostTask.js:119@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerPostTask.js:177@bd1b10d8245d`.
- OBSERVED B2, `Source packages/scheduler/src/forks/SchedulerNative.js:63@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerNative.js:98@bd1b10d8245d`.
- OBSERVED B3, `Source packages/scheduler/src/forks/SchedulerMock.js:488@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerMock.js:504@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerMock.js:528@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerMock.js:558@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerMock.js:610@bd1b10d8245d`, `Source packages/scheduler/src/forks/SchedulerMock.js:641@bd1b10d8245d`.

## Invariants

PostContinuation checks host priority, delay, continuation route,
both callback priorities and cancellation. NativeBinding checks priority
selection, the remaining callback and guard count. FlushControls fixes
the drained log, clock and pending bit at every stop.

## Model

PostTask crosses five priorities and two host capabilities with one
continuation. A controlled TaskController, clock, timers and Promise
queue expose the browser entry's requests. NativeScheduler supplies
a host with distinct priorities 11 through 15 in one process and lets
the JavaScript scheduler run in another. These are adapter observations.
Browser arbitration and native runtime internals belong to the host.
MockControls uses two normal tasks, a continuation, a delayed immediate
task and six checkpoints.
The checks require each next checkpoint through termination and preserve
the host choice. Runtime grading checks each priority once per host,
including its cancellation result. The native and mock traces must
reach their last checkpoints with every required observation.
PostTask records the delay of the first request throughout
the trace. The continuation's own options are checked by the adapter.
NativeScheduler checks priority selection before the callback runs. The release uses `scheduler@0.28.0`.

## Rulings

R-306 bounds the traces. R-307 records the error paths.

## Verification and completion

Run `react-tla check --only PostTask --only NativeScheduler --only MockControls`. In the source checkout run
`pnpm exec vitest run tree/l0/package-helpers/helpers.test.mjs -t 'scheduler'`. The pin tests require
the current helpers build.

<!-- Ruling records -->

## R-306

Checked bound. PostTask, NativeScheduler and MockControls
reached 40, six and seven distinct states respectively. Misrouting idle
work, dropping the native binding and advancing suppressed time violate
their assigned invariants. Each source and mode accepts ten postTask,
two native and one mock traces and rejects one change per trace.

## R-307

INTENDED, evidence for B1–B3. The postTask adapter
suppresses host cancellation rejection and intentionally reports callback
errors through a timer. The runner checks error identity. The native
entry explicitly disables four unsupported methods. The mock's checked
flush protects an uncleared log. The runner asserts each guard.
