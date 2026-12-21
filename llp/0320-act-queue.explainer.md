# act scope and queue draining

**Type:** Explainer
**Status:** Active
**Systems:** Development React test scopes at the pin

## Intent and status

The profile follows properly nested test scopes with successful
settlement. Jobs represent completed work in a single shared queue.

## Behaviour

### B1: Drain when the outer scope is ready

Nested entry adds depth and shares the queue. Synchronous nested exit
decreases depth without draining. Deferred exit sets `waiting` and
keeps depth until `Resolve`. Both synchronous exit and successful
asynchronous resolution start draining only from depth one.
`FlushOutsideScope` requires zero scope depth and no wait whenever
draining is active.

TLA tree/l1/act-queue/ActQueue.tla#FlushOutsideScope

### B2: Carry new work through the drain

`Enqueue` appends a fresh number to both the pending and issued words,
including while draining. `FlushOne` moves the pending head to the
completed word. `FIFOWork` equates that completed prefix followed by
the pending suffix with the issued word. Each abstract job accounts for
one completion. React can resume a continuation within the same queue
entry, so one abstract job does not count callback invocations.

TLA tree/l1/act-queue/ActQueue.tla#FIFOWork

### B3: Use caller-provided work

The zero-budget caller queues two jobs in nested scopes, exits the inner
scope, waits for the outer result, flushes a job, appends another and
finishes. `CallerProgress` checks next-step enabledness through position
11. `CallerQueue` checks no completed job through position 7, depth one
and waiting at 6, and `<<1, 2, 3>>` with draining off at 12.

The first drained job finishes before the third job arrives. Swapping
those two calls preserves the final FIFO list. The caller checks depth,
waiting, draining, the issued prefix and the published prefix on every
step so the swap cannot pass.
The cursor advances once per call and stops at the last position.

TLA tree/l1/act-queue/ActQueueCaller.tla#CallerProgress
TLA tree/l1/act-queue/ActQueueCaller.tla#CallerQueue

## Sources

- COMMENTED B1 and B2, `Source packages/react/src/ReactAct.js:29@f732f2ad70f3` and `Source packages/react/src/ReactAct.js:269@f732f2ad70f3`. The first entry begins the scope logic. The drain rereads queue length and can preserve a suspended callback or handle a throw.
- DERIVED B3 from the imported actions.

## Invariants

On each flush, moving the head from pending to completed preserves
their concatenation. `Finish` requires an empty pending queue.

## Model

Both explorer profiles allow two nested entries, enqueue, synchronous
inner exit, deferred outer exit, resolution and a flush. There is
budget left after a single enqueue to try a further enqueue during
drain in either profile. The caller exercises the drain append after
two earlier admissions by using the imported actions directly.

The specs admit stuttering without fairness. In particular, the model
allows a wait to persist or a drain with pending work to stall. A
test helper can use the FIFO completion result under nonoverlapping,
successfully settled scopes. Proving an await eventually settles or
that a rewrite preserves concrete task and continuation scheduling
requires an additional correspondence and progress premise.

## Rulings

[R-141](0320-act-queue.explainer.md#r-141) records 54 primary states
(three admissions at depth at most two), 45 alternate states (two
admissions at depth at most three) and 13 caller states. [LLP 0435](0435-act-continuations.explainer.md#b1)
adds overlap, rejection, diagnostics and suspended continuations.

## Verification and completion

For the supported act run, replay visits positions 0 through 12 in order.
The nested and pending checkpoints alone do not establish settlement.

```sh
react-tla check --only ActQueue --only ActQueue.alt --only ActQueueCaller
NODE_ENV=development node kit/replay/core-api.mjs act main development mutation
```

The selectors include seven model mutants. With the
[pinned build](0485-reading-evidence.guide.md#build-provenance), repeat for `main` and
`release` and `mutation` and `persistence`. In development the fixture
runs an awaited asynchronous outer scope with a synchronous nested
scope, using three client roots. It expects empty effect logs after the
nested return and before resolving the outer barrier, then effects
1, 2, 3 and return value `done`. A reordered completion control is
rejected. Run the same variants with `NODE_ENV=production` and
`production` to check only that the public entry is absent.

<!-- Ruling records -->

## R-141

correspondence, finite verification. NESTED AWAITED ACT. Everystate exhausted 54 primary,
45 alternate and 13 zero-budget caller states. The scenario budgets
are three jobs at depth two, then two jobs at depth three. The fixed
caller opens two scopes, waits for the outer result and appends work
during the drain. Seven mutants were rejected. In both host modes the
development pin and release produce no observed effects before the
outer resolves, followed by effects 1, 2, 3. Production omits the
entry. The earlier caller deadlocked because the depth check was
parsed as a separate guard on exit rather than part of the drain
decision. Parenthesizing the drain condition restores nested exit.
This profile leaves overlapping scopes, rejection, diagnostic
timing and suspended continuations open.
