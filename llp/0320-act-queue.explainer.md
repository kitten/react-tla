# act scope and queue draining

**Type:** Explainer
**Status:** Active
**Systems:** Development React test scopes at the pin

## Intent and status

The model follows nested, properly awaited test scopes. Jobs are
projected to observable completion in order.

## Behaviour

### B1: Drain when the outer scope is ready

A nested scope shares the enclosing queue. A nested return leaves
the queue with the outer scope. An asynchronous outer return waits
for settlement before starting its drain.

TLA tree/l1/act-queue/ActQueue.tla#FlushOutsideScope

### B2: Carry new work through the drain

The queue accounts for each job once in insertion order. An effect
can enqueue later work before the awaited outer call settles.

TLA tree/l1/act-queue/ActQueue.tla#FIFOWork

### B3: Use caller-provided work

The fixed caller exercises nested admission, an outer wait, and
a job appended during the drain with zero explorer budget.

TLA tree/l1/act-queue/ActQueueCaller.tla#CallerProgress
TLA tree/l1/act-queue/ActQueueCaller.tla#CallerQueue

## Sources

- COMMENTED B1 and B2, `Source packages/react/src/ReactAct.js:29@f732f2ad70f3` and `Source packages/react/src/ReactAct.js:269@f732f2ad70f3`.
- DERIVED B3 from the imported actions.

## Invariants

The checks cover queue ownership and ordering during the bounded drain.

## Model

`ActQueue` separates admission, scope exit and drain steps.
The replay observes effects from three client roots.

## Rulings

R-141 records the checked bounds.

## Verification and completion

Run both configurations, the zero-budget caller and the mutants.
Replay the nested asynchronous scope on the development pin and
release. The production entries do not expose `act`.
