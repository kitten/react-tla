# Observing dependency caches, committed ref cells and custom comparisons

**Type:** Explainer
**Status:** Active
**Systems:** Client useMemo, useCallback, useRef, Suspense and memo

## Intent and status

[Q110](0003-sources-and-rulings.explainer.md#q110) admits
`CacheObservationEnvironment` for the conditions below. Q110a limits
reuse and discard or restore to bounded observational guarantees on
the checked React pin and release. React may evict caches outside
these conditions. A program relying on permanent cache retention
needs an independent justification. Q110b limits the exception to
[Q107](0003-sources-and-rulings.explainer.md#q107) to B3 and B4.
[Default comparison](0317-memoization.explainer.md#b4-check-all-prop-identities-together-on-a-default-memo-row)
keeps its own interface.

## Behaviour

<a id="b1"></a>
### B1: Observe a retained update or a keyed remount

Use `C == INSTANCE CacheObservationEnvironment`. Declare and justify
`cacheStableInputs` for B1 and B2. Keep the hook positions fixed in
one component. Use a dependency list of fixed length and a fresh
callback expression on each entry. The pure memo factory produces a
fresh object on each invocation. Encode each dependency by its
Object.is class, with one token for NaN, distinct tokens for positive
and negative zero, and separate tokens for distinct objects.
Track object, callback and cell identities independently.

Record snapshots with fields `deps` (a sequence), `memo`, `callback`,
`cell` and `current`. Use `"empty"` for the initial ref value. The
caller may write a token to the committed ref before sampling
`before`. Allow no intervening writes, including during render.
Supply `retained` as true for the same mounted slot and false after
a key change.

- `C!Reuse(before, after, retained)` checks both the memo object and
  callback. Each identity survives exactly when the slot is retained
  and all dependencies compare equal.
- `C!RefCell(before, after, retained)` checks that the retained cell
  preserves its identity and current value across either cache outcome.
  A remount supplies a fresh cell with the initial value.

TLA tree/l0/hook-dispatch/CacheObservations.tla#DependencyReuse
TLA tree/l0/hook-dispatch/CacheObservations.tla#CommittedCell

<a id="b2"></a>
### B2: Discard unpublished work and observe the next publication

Supply the ordered sequence of subject layout snapshots during the
attempt and retry. Exclude any earlier mount and the Suspense fallback.
Sample the attempted identities independently after the component has
run its hooks.

- `C!Discard(attempt, retry, publications)` covers an initial render
  that suspended before publication. Retrying the same dependencies
  starts with a new memo object, callback and empty cell. Only the
  retry reaches layout.
- `C!Restore(before, attempt, restored, publications)` starts at an
  existing commit. A change of dependencies computes a new pair with
  the same ref cell. Suspend that attempt or yield after the hooks
  and interrupt it. Synchronously restoring the old dependencies
  publishes the entire original snapshot once. The abandoned pair
  never appears in the subject's layout log.

TLA tree/l0/hook-dispatch/CacheObservations.tla#DiscardedMount
TLA tree/l0/hook-dispatch/CacheObservations.tla#RestoredCommit

<a id="b3"></a>
### B3: Compare incoming props and observe the child separately

Declare `comparatorPureTotal`. Require a pure, total Boolean comparator
on the bounded immutable prop domain. Supply the domain `props` and the
entire function `table` on `props \X props`. For example,
`[p \in props \X props |-> p[1] = p[2]]` compares two label tokens.
Partial tables fail even if the observed pair has an entry. The caller
must establish that the real comparator implements this function for
all pairs. Include every input it reads in the tokens. In this profile
the comparator reads the label alone. The component ref has its own
identity test, independent of the hook cell in B1.

Use `C!Compare(props, table, previous, incoming, refChanged, work, observation)`
for a single retained memo component. A parent submits fresh props.
The Boolean `work` selects a simultaneous local state change in the
child. Observe the ordered argument pairs in `calls`, the child body
entry flag in `rendered`, the published prop token in `observed` and
the boundary notification flag in `caught`.

The call sequence is `<<<<previous, incoming>>>>` and no exception is
caught. A rejecting comparator or changed ref enters the body with the
incoming props. An accepting comparator with unchanged ref keeps the
previous props. In the latter case local work still enters the body.
Without local work the body is skipped. A comparator accepting distinct
props can therefore leave stale output. Purity alone establishes no
equivalence between the two prop values.

TLA tree/l0/hook-dispatch/CacheObservations.tla#ComparatorResult

For a single enumerable label token, compare the custom comparator's
decision on this ordered pair with token equality. Where they agree,
the rendered flag and observed label must satisfy the
[default memo contract](../public/contracts/MemoContract.tla). Encode the
old ref as FALSE and the next ref by its changed bit. With child work and
equal tokens the two props records coincide even if React reuses the old
object. This projects values, never the number of comparator invocations.
An accepting decision on unequal labels invalidates this implication
without the guard. A stale label after rendering a changed prop fails it
even with the guard.

TLA tree/l0/hook-dispatch/CacheObservations.tla#DefaultMemoAgreement

<a id="b4"></a>
### B4: Isolate a throwing comparator

Declare `comparatorFault` for the explicit fault branch
`C!ComparatorFault(previous, incoming, observation)`. Use a stable
ref, no child work, a comparator throwing the same error on every
attempt, and a mounted class boundary with a derived fallback state.
Record the same fields as B3. Every recorded argument pair matches
the update and at least one call occurs. The child body stays out,
the boundary catches the error and the published token is the
reserved `"fallback"`. No retry count is promised. Throwing is
excluded from the total table in B3.

TLA tree/l0/hook-dispatch/CacheObservations.tla#ComparatorError

## Boundary contract

The fixture uses the mutation host outside Strict Mode. It isolates
one subject, one parent update or retry, and the stated local work.
The caller supplies the scheduling and identity premises. The audit
records declarations and cannot prove JavaScript purity. Additional
interruptions, refresh, omitted or changing dependency lists, context
changes and interactions between components require other evidence.
[LLP 0434](0434-memo-attempts.explainer.md) covers separate internal
experiments with refresh, invalid lists and Strict Mode.

## Sources

- B1 and B2 use `Source packages/react-reconciler/src/ReactFiberHooks.js:455@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2689@bd1b10d8245d`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2991@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:3024@bd1b10d8245d`.
- B3 and B4 use `Source packages/react-reconciler/src/ReactFiberBeginWork.js:530@bd1b10d8245d`
  and `Source packages/react-reconciler/src/ReactFiberThrow.js:105@bd1b10d8245d`.
- [LLP 0453 B3](0453-hook-observations.explainer.md#b3) supplies the
  earlier internal controls.

## Invariants

Each action after the initial state constructs a sample and checks
the corresponding public relation. Update samples check dependency
reuse and ref continuity separately. The mount and update retry actions
check the attempted identities and publication sequence. The comparison
and fault actions use independent observations and properties.

## Model

The primary profile enumerates dependency lists of lengths zero
through two over NaN and both signed zeros. The alternate uses two
reference tokens. Both profiles check every pair of equal-length lists
for a retained update and remount, every list for mount retry, and
each distinct equal-length pair for restoration. Two prop labels
give sixteen total Boolean tables. Each table runs with four ordered
prop pairs and both values of each ref and work flag. Each pair also
has a fault branch.

## Rulings

[R-390](#r-390) records the bounds and negative controls.

## Verification and completion

Run `pnpm check --only CacheObservations --only CacheObservations.alt`
and `pnpm exec vitest run tree/l0/hook-dispatch/cache-observations.test.mjs`.
In a packed consumer run
`NODE_ENV=production pnpm exec node node_modules/react-tla/tree/l0/hook-dispatch/cache-observations.mjs release production`.
For development change the mode in both positions. The script captures
React observations before loading the public module for replay.

## R-390

INTENDED under Q110, Q110a and Q110b. The primary and alternate
profiles reach 534 and 324 distinct states and catch eighteen mutants including the two B3 projection controls.
On `bd1b10d8245dafb4aa78bd459ea546464fd0faa0` and React 19.3.1,
development and production each pass sixteen updates, three discarded
mounts, four restored updates, 256 ordinary comparisons and four fault
cases. Two restorations use suspension and two use scheduler yields.
The accepting comparison with child work and stable ref renders the
previous label with updated local state.

Each runtime profile rejects eight negative controls. These change
the callback, erase the ref write, reuse the abandoned memo, publish
the suspended attempt, invert body entry, lose the caught error,
supply a partial comparator or present the fault as an ordinary
comparison. The audit test requires the three distinct premise IDs
and passes with all three justified.

## Independent check of the comparison premise

At bd1b10d8245d and on 19.3.1, use the mutation host without probes.
Mount a fresh memo component and synchronously update its one prop,
optionally changing its ref and dispatching local work in the same turn.
For each of 16 Boolean tables on two labels, take all four ordered
pairs and both settings of the ref-change and work bits. Record the
comparator arguments, body entries and final label and local state.
Development and production on both builds gave 256 matches each.
128 inputs per configuration agreed with equality on the observed
pair. In 32 others a stable ref and an accepting custom comparison
kept the prior distinct label, including when local work ran the body.
This exercises the boundary at ReactFiberBeginWork.js:526–535 and
rules out applying the default label observation unconditionally.
