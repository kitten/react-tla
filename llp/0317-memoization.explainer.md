# Memo reuse and component bailout

**Type:** Explainer
**Status:** Active
**Systems:** React client hooks and memo components

## Intent and status

A hook's reuse decision applies to its stored value or callback.
A component bailout depends on prop comparison and scheduled work.
The profiles compare two ordinary renders without StrictMode or
hot reload.

## Behaviour

### B1: Reuse a hook result with matching dependencies

In the two-render fixtures with both lists present and of the same
length, the hook reuses the result when entries match positionally
under `Object.is`. The model uses symbolic identity classes and
checks empty lists and singleton lists. Two empty lists match.
The absent-list case omits the list on both renders and uses a new
result. Repeated NaN is stable while a change from positive to
negative zero is visible.

TLA tree/l0/memoization/Memoization.tla#Dependencies

### B2: Bail out of a memo component only when its update can be skipped

The default props comparison uses the same shallow identity relation
as LLP 0313 on the projected props. A custom comparator supplies
its own verdict. A changed ref with an equal custom comparator
requires a render in the `ref` fixture. The `missing` case models
selected work with otherwise equal default props and an unchanged
ref. The replay dispatches a local state update before the second
root render. The source work check also considers context, which
has no dedicated witness here.

TLA tree/l0/memoization/Memoization.tla#ComponentDecision

### B3: Supply the comparisons from the caller

The caller uses `Probe` with `empty` and then `missing` at zero
exploration budget and an empty case alphabet. `CallerProgress`
checks enabledness at positions 0 and 1. `CallerResults` requires
both decisions true at position 1 and both false at position 2.

The two driver steps must advance one position at a time, preserve the
zero budget and stop at position two. The selected examples must be
`empty` then `missing`. The caller checks the full observation for
each example, so an equivalent decision on a different input cannot count.

TLA tree/l0/memoization/MemoizationCaller.tla#CallerProgress
TLA tree/l0/memoization/MemoizationCaller.tla#CallerResults

<a id="b4"></a>
### B4: Check all prop identities together on a default memo row

For a retained component with the default comparator, `CanBailOut`
requires equal projected key sets, equal identity tokens for each prop,
an unchanged ref and no selected work. The caller supplies stable
`Object.is` tokens for each enumerable own string prop, including a
distinct token for each fresh inline callback or object. A render remains
permitted even when the row could bail out. `Props` compares all the
observed tokens with the incoming row after a render or with the previous
row after a permitted skip. Use immutable props and exclude custom
comparators, remounts, concurrent attempts, hot reload and Strict Mode.
The caller associates all rows with the same parent publication.
For the bounded custom comparison and explicit fault branch under
Hook observation use [LLP 0455 B3 and B4](0455-cache-observations.explainer.md#b3).

TLA tree/l0/memoization/MemoRows.tla#BailoutGate
TLA tree/l0/memoization/MemoRows.tla#CommittedProps
TLA tree/l0/memoization/MemoRows.tla#ExactOffers

## Sources

- DERIVED B4 from B2 and the ordinary component replay with inline props.

- TESTED B1, `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes callback by comparing inputs"` and `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes value by comparing to previous inputs"`.
- TESTED B1, `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "always re-computes if no inputs are provided"`.
- COMMENTED B2, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:470@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:538@f732f2ad70f3`.
- DERIVED B3 from the imported decisions.

## Invariants

The two decision predicates are guarded by `profile # "none"`.
Every case in the positive-budget alphabet can be reached on the
first `Next`. The primary includes all positive and negative decision
cases. The alternate includes hook reuse through `ref` and component
bailout through `custom`. The fixed caller advances independently of
`Next` and the budget. Both specifications allow stuttering without
fairness.

## Model

`Reuse` checks presence of both lists before comparing tuples.
`CanBailOut` checks the work and ref gates before the chosen comparator.
The imported `Shallow` from `ClassComparison` checks the enumerable own-key
projection with equality of identity tokens. Here props have just
one modeled scalar field in B2. B4 uses either a callback alone or
a callback and object. `MemoRows` independently computes eligibility
with `Shallow`, checks the public result after each permitted choice,
and enumerates both render decisions and every candidate observed row
against the exact allowed set. This also detects a relation that accepts
extra observations or forbids an eligible render. Neither the number nor the order of
comparator calls is observed.

## Rulings

[R-358](#r-358) covers default memo rows. R-136 records the checked bounds. [LLP 0434](0434-memo-attempts.explainer.md#b1)
adds invalid dependencies, discarded work, StrictMode, hot refresh
and comparator effects. These checks can
detect an inverted reuse or render decision at the fixture boundary.
A library must establish functional equivalence independently of
memoization and justify any identity or render-count dependency with
the relevant cache, purity and scheduling premises. A formal
contextual equivalence proof for adding or removing memoization would
need those premises and an observation relation beyond these pairs.

## Verification and completion

B4 uses `react-tla check --only MemoRows` and
`pnpm exec vitest run tree/l0/memoization/inline-rows.test.mjs`.

Run `react-tla check --only Memoization --only Memoization.alt --only MemoizationCaller`.
The primary allows two probes over `same`, `empty`, `missing`,
`changed`, `ref`, `custom` and `customDifferent`. The alternate
allows one probe over `missing`, `changed`, `ref` and `custom`.

Run `NODE_ENV=development pnpm exec node kit/replay/core-api.mjs memoization main development mutation`.
Repeat for `release`, both modes, and the persistence host setting.
Each of the seven cases checks agreement between callback and value
identity, computation count, and the memoized component render count
in a separate root. Each inverted model decision disables the replay
transition. The work case observes the render over the combined
dispatch and root update window, with no separate work-lane trace.
The witness must select the requested profile in one step. For example,
equal dependencies and empty dependencies can give identical decisions.

R-136's historical main run uses the archive and matching React
build named in [LLP 0325](0325-children-map-replacement.explainer.md#verification-and-completion).
The same command in the current checkout uses the SHA from `react.sha`.

<!-- Ruling records -->

## R-136

correspondence, finite verification. MEMO DECISIONS. The primary allows two comparisons
over seven fixed profiles, the alternate one comparison over four,
and the fixed caller provides two profiles with zero explorer budget.
Everystate exhausted 15, 5 and 3 distinct states. Nine isolated
mutants were rejected. The seven hook-pair and component decisions
replay at the pin and on React 19.3.1 in both modes. Each inverted
decision is rejected. The dependency lists have equal arity whenever
both are present. These ordinary render pairs do not establish
StrictMode call counts, hot reload behavior, concurrency across
pending attempts, or custom comparator side effects.

## R-358

INTENDED in the contract catalogue. The former interface lacked default memo
observations. At two identity tokens, two prop shapes, two ref cases and
both work flags, B4 reaches 294 distinct states. Four mutants ignore
the ref gate, keep a stale callback, keep a stale object or force a
skip. The inline-row replay checks two retained rows with fresh callback
and object references on the pin and React 19.3.1. Assigning both
fields the same token was a modelling error that concealed a copy from one
field into the other. The three frames now use twelve distinct tokens.
The replay rejects both directions of copying and either stale field.
Eligibility grants no render-count guarantee.
