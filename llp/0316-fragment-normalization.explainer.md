# Fragment normalization and child continuity

**Type:** Explainer
**Status:** Active
**Systems:** React client reconciliation at the pin

## Intent and status

Check which outer sibling description reaches the existing reconciliation
contract when one child is wrapped in a Fragment. The checked profile
has one keyed stateful child.

## Behaviour

### B1: Unwrap one unkeyed Fragment without a ref at the top

The top-level wrapper is transparent when its key is absent and its
ref prop is undefined. This step runs once. The inner wrapper of
a nested pair of Fragments remains an outer sibling group. A keyed
or refed Fragment also remains a group.

TLA tree/l0/fragment/FragmentNormalization.tla#OuterShape

### B2: Preserve the lifetime when the normalized description is retained

The plain child and the same child inside one transparent wrapper
preserve state. Adding another wrapper or introducing a keyed group
can replace the previous outer sibling and remount the child.
Keeping the same keyed group and child preserves the state in the
checked pair of renders.

TLA tree/l0/fragment/FragmentNormalization.tla#Continuity

### B3: Allow independent callers

An explicit caller checks the transparent and nested cases at zero
exploration budget.

TLA tree/l0/fragment/FragmentNormalizationCaller.tla#CallerProgress
TLA tree/l0/fragment/FragmentNormalizationCaller.tla#CallerContinuity

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactChildFiber.js:1851@f732f2ad70f3`.
- TESTED B2, `Test packages/react-reconciler/src/__tests__/ReactFragment-test.js "should not preserve state between unkeyed and keyed fragment"`.
- DERIVED B2 and B3 using LLP 0025 after normalization.

## Invariants

The normalized profiles refine the existing sibling observation contract.

## Model

`FragmentNormalization` supplies the outer sibling description to
`ChildReconcileContract`. The fixed caller uses the same actions.

## Rulings

R-135 records finite checks for these profiles. The ref case models
wrapper retention at this boundary. Fragment instance operations
and attachment need separate DOM correspondence.

## Verification and completion

Check the primary, alternate, caller and isolated mutants.
Replay the four unrefed state-continuity pairs at the pin and
release, and reject the opposite observation for each pair.
