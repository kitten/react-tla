# Reconciler priority scopes and explicit flushes

**Type:** Explainer
**Status:** Active
**Systems:** Custom reconciler, concurrent mutation root and mock scheduler

## Intent and status

Track a container request from a nested priority scope to its callback,
then update and remove the public root instance. Distinguish synchronous
work from passive work by yielding at layout on the default lane.

## Behaviour

<a id="b1"></a>
### B1: Enter and leave a deferred scope

From continuous priority, `deferredUpdates` invokes its callback with
zero arguments at default priority. A nested discrete callback temporarily
changes that priority. The deferred callback sees default again after
the inner return. The outer caller gets continuous back on either return
or throw, with the same result or exception object.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#DeferredScope

<a id="b2"></a>
### B2: Supply the discrete arguments and restore the caller

`discreteUpdates` delivers four distinct arguments in order. An inner
deferred callback runs at default priority before control returns to
discrete priority. The continuous caller receives its original priority
and the callback result or exception.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#DiscreteScope

<a id="b3"></a>
### B3: Flush the queued update on exit even on throw

`flushSyncFromReconciler` runs its callback at discrete priority with no
arguments. The queued request is invisible inside the callback. The
wrapper flushes before the caller receives the result or thrown object.
A nested call during layout still sees the active commit. The no-argument
form returns undefined and flushes a queued removal.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#FlushOnExit

<a id="b4"></a>
### B4: Distinguish a busy flush from an outside flush

`flushSyncWork` returns true in the component body, layout, root callback,
passive setup and cleanup. Outside these calls it returns false, even when
it commits a pending discrete request. A default request remains pending.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#SyncContext

<a id="b5"></a>
### B5: Query the execution context directly

`isAlreadyRendering` is true at each render and commit observation of B4,
including passive effects. It is false after returning from the work.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#RenderContext

<a id="b6"></a>
### B6: Drain passive work once

`flushPassiveEffects` initially returns false. Yielding after layout on
the default lane leaves the passive setup pending. The explicit flush
runs it and returns true. A second call returns false. A discrete mount
already ran the setup before returning, so both explicit calls return
false. The sync update runs cleanup before the replacement setup and
removal cleans up once.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#PassiveDrain

<a id="b7"></a>
### B7: Submit an ordinary container request

`updateContainer` with a null parent returns the lane for the active
priority. A discrete scope alone leaves publication to the explicit
flush. B3 publishes on scope exit. The initial callback is bound to the
public class instance and reads the committed value 1 after layout.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#QueuedRequest

<a id="b8"></a>
### B8: Submit a synchronous update and removal

With the mounted class instance as parent, `updateContainerSync` returns
the discrete lane at continuous priority. Before flushing the caller
reads 1. After flushing the same instance receives the callback with
value 2. A null element, parent and callback remove it and clear the ref.

TLA tree/l3/reconciler-priority/PriorityEntries.tla#SyncRequest

## Sources

- OBSERVED B1, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1857@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1876@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1902@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1933@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1941@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-reconciler/src/ReactFiberReconciler.js:458@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4669@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react-reconciler/src/ReactFiberReconciler.js:347@bd1b10d8245d`.
- OBSERVED B8, `Source packages/react-reconciler/src/ReactFiberReconciler.js:366@bd1b10d8245d`.

## Invariants

A synchronous flush leaves deferred work for the scheduler. Each request
with a callback has one observation after layout. The passive setup
appears in exactly one of the mount and explicit drain windows.

## Model

PriorityEntries chooses one of the three scopes and a normal return or
throw. Each trace checks the scope, publication, explicit flush, update
and removal in order. The model carries the host value and a pending
passive flag across steps. The driver reads the returned lane through
the host's event priority constants, stores the callback receiver by
identity and checks the phase queries at each event.

## Rulings

R-233 covers one root, one nested priority change and one synchronous
update after a completed mount.

## Verification and completion

Run `pnpm check --only PriorityEntries` and
`pnpm exec vitest run tree/l3/reconciler-priority/priority.test.mjs`.

## R-233

Q69 checked bound under Q4. The six programs exhaust 36 distinct states.
The React pin `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1
with the published reconciler agree on the six traces in both modes,
including the three propagated callback exceptions. Eight altered traces
are rejected per process. Eight mutants change priority, arguments,
exceptional exit, both context queries, drain count or either request lane.
Each fails its named property.
