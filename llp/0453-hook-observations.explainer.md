# Measuring state, reducer and hook cache behavior

**Type:** Explainer
**Status:** Active
**Systems:** Client dispatch, hook identities and retained dependency caches

## Intent and status

A library rewriting a state hook can compare the final value, the
publication count and the component's body entries separately.
B1 and B2 specify public observations. B3 is an internal control only. For the bounded exception
for hook caches, use
[the separate cache environment](0455-cache-observations.explainer.md).

## Behaviour

<a id="b1"></a>
### B1: Observe initialization and dispatcher identity

Use `HookObservationEnvironment` with its dependency
`UseReducerContract`. The public relation
`Mount(kind, arg, lazy, devStrict, calls, stored, initialize)` takes
a kind of `"state"` or `"reducer"`. Supply a single token for the
state initializer closure or the reducer's initial argument. For a
state initializer record that closure's token on each invocation.
For a reducer initializer record each actual argument. The ordinary
value form has no calls and stores the supplied argument.

In the lazy form the caller supplies a pure one-argument mapping from
that token to the initialized value. Check one call, or two calls
when development StrictMode invokes the initializer twice. For state,
a lazy wrapper can return the stored function itself. For a reducer,
a function passed as the ordinary initial argument remains the value.
The stored function's identity is observable without calling it.
`StableDispatch(before, after)` compares the dispatch tokens from the
same hook slot and same mount across a completed update.

TLA tree/l0/hook-dispatch/HookObservations.tla#MountAndIdentity

<a id="b2"></a>
### B2: Name the measured projection of a single batch

- `Value(previous, actions, stored, reduce)` checks the ordered
  nonempty action list with the supplied pure two-argument function.
  For state, a function action computes a replacement from the
  accumulated value. A queued prefix contributes its actions too.
- `Published(site, previous, stored, frames)` checks the additional
  host publications. A render dispatch produces the one restarted
  publication. At an event, layout or passive site a batch restoring
  the previous value contributes zero frames. A changed result
  contributes one. Encode values by Object.is class, distinguishing
  signed zeros and using one token for NaN.
- `Entered(kind, site, pending, previous, stored, entries)` checks the
  body count for this isolated, non-Strict batch. A render dispatch
  gives two entries. Outside render an equal single state update on
  a clear queue can take the eager bailout in this profile, giving
  zero. A reducer dispatch enters once even when it restores the
  previous value. A state dispatch with outstanding work also enters
  once in the checked cases.

Use the site strings `"render"`, `"event"`, `"layout"` and `"passive"`.
Supply `"none"` for one clear dispatch, `"queued"` for one older
action followed by this dispatch, or `"lane"` for the measured
outstanding work control outside render. Layout and passive observations
subtract a matched parent-trigger control. The caller supplies these
premises. No arbitrary preemption, batching or deadlines are implied.

TLA tree/l0/hook-dispatch/HookObservations.tla#ValueAndFrames
TLA tree/l0/hook-dispatch/HookObservations.tla#BodyEntry

<a id="b3"></a>
### B3: Compare dependency reuse and the committed ref cell internally

At one fixed position in this fixture a retained render with equal
dependencies reuses the memo result and callback. Changing the
dependency replaces both, preserving the ref cell. Starting a
different dependency in an aborted render and synchronously committing
the old dependency restores the committed observations. Remounting
starts all three identities anew.

A separate memo component has a pure comparator returning one supplied
boolean. In this isolated update, selection of the component's own
work or a changed ref prevents the skip even if the comparison accepts
the props. Its ref input is independent of the hook cell above. These
fixtures offer no public custom-comparison or cache-retention premise.

TLA tree/l0/hook-dispatch/HookObservations.tla#CommitCache

## Sources

- [LLP 0332](0332-usestate-bailout.explainer.md) and
  [LLP 0333](0333-usereducer-bailout.explainer.md).
- `Source packages/react-reconciler/src/ReactFiberHooks.js:1981@bd1b10d8245d`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:3762@bd1b10d8245d`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:2689@bd1b10d8245d`.
- `Source packages/react-reconciler/src/ReactFiberHooks.js:3024@bd1b10d8245d`.

## Invariants

Initialization, value and frame count, body entry, and the internal
cache control have separate properties. Agreement on one projection
makes no claim about the others.

## Model

The primary finite explorer uses both hook kinds. The alternate uses
state only. It covers signed zero, NaN and an identity updater across
the measured sites. Runtime replay also includes ordinary numbers
and a nonidentity updater. The fixture observes data from the
existing dispatch probes before applying the public relations. Only
the pin's state probe instruments the eager branch. Release replay
uses the resulting value, frame count and body entries. Cache controls
use the published host props and a separate uncommitted render marker.
Each observation table uses a cursor as its only variable. A passing
scan must visit one distinct state per supplied row.

## Rulings

[R-385](#r-385) records the scope and evidence.

## Verification and completion

Run `react-tla check --only HookObservations --only HookObservations.alt`.
In a source checkout run `pnpm exec vitest run tree/l0/hook-dispatch/hook-observations.test.mjs`.
In the consumer project run
`NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l0/hook-dispatch/hook-observations.mjs release production`.
Use development in both positions to check double initialization.

## R-385

INTENDED. At the primary and alternate bounds the two profiles reach
342 and 171 distinct states and catch ten mutants. The pin and
React 19.3.1 in both modes each agree with 110 state and 110 reducer
dispatch observations, twelve mount cells, four cache transitions
and eight comparison controls. All four runtime tables reject an
altered observation. On the clear equal NaN event both hooks preserve
the value with zero additional frames. State enters zero times and
the reducer enters once. A claim of equal body counts would fail.

MODEL-CORRECTION in the first pin harness configuration. Disabling
instrumentation also disabled the eager-hit counter while keeping its
assertion. The state hook skipped the body as expected on the clear
equal event. Restoring the existing pin probe recorded the hit. The
release checks require no private counter.
