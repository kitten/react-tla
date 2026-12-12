# Memo reuse and component bailout

**Type:** Explainer
**Status:** Active
**Systems:** React client hooks and memo components at the pin

## Intent and status

A hook's reuse decision applies to its stored value or callback.
A component bailout depends on prop comparison and scheduled work.
The profiles compare two ordinary renders without StrictMode or
hot reload.

## Behaviour

### B1: Reuse a hook result with matching dependencies

With a dependency list on both renders, equal entries at the same
positions permit reuse. The model uses symbolic Object.is classes
and admits equal list lengths. Two empty lists match. Omitting the list
makes the hook use the new result. In the runtime fixtures, repeated
NaN is stable while a change from positive to negative zero is visible.

TLA tree/l0/memoization/Memoization.tla#Dependencies

### B2: Bail out of a memo component only when its update can be skipped

The default props comparison uses the same shallow identity relation
as LLP 0313. A custom comparator supplies its own verdict. Changed ref
identity and selected state or context work can require a render even
when the comparator reports equality. The checked work case uses a
local state update.

TLA tree/l0/memoization/Memoization.tla#ComponentDecision

### B3: Supply the comparisons from the caller

The caller provides comparisons with empty and absent lists at zero
exploration budget.

TLA tree/l0/memoization/MemoizationCaller.tla#CallerProgress
TLA tree/l0/memoization/MemoizationCaller.tla#CallerResults

## Sources

- TESTED B1, `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes callback by comparing inputs"` and `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "memoizes value by comparing to previous inputs"`.
- TESTED B1, `Test packages/react-reconciler/src/__tests__/ReactHooksWithNoopRenderer-test.js "always re-computes if no inputs are provided"`.
- COMMENTED B2, `Source packages/react-reconciler/src/ReactFiberBeginWork.js:470@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:538@f732f2ad70f3`.
- DERIVED B3 from the imported decisions.

## Invariants

The finite search checks both reuse and bailout decisions in each
admitted profile.

## Model

`Memoization` imports the shallow comparison from `ClassComparison`.
The profiles project intended render decisions and stable identity
classes. They leave scheduling and cache lifetime outside this slice.

## Rulings

R-136 records the checked Q69 bounds.

## Verification and completion

Check the primary, alternate, caller, and isolated mutants. Replay
hook result identity and render observations across both builds and
modes. The replay rejects each inverted decision.
