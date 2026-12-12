# DOM Fragment ref and listener lifetime

**Type:** Explainer
**Status:** Active
**Systems:** React DOM Fragment instances at the pin

## Intent and status

A Fragment ref supplies the instance owning the listener
registration. This profile checks immediate host children.

## Behaviour

### B1: Keep the listener attached to the live children

Registering on the Fragment applies the listener to its current
host children. Subsequent insertion adds that child to the binding.
Deletion removes the binding from the detached node. The stable
object ref keeps the same Fragment instance during these updates,
and unmount clears the ref.

TLA tree/l3/fragment-refs/FragmentListeners.tla#LiveAttachment

### B2: Account for delivery at the current binding

An event at a bound host child delivers once per dispatch. An event
on a detached child delivers nothing. The caller also checks that
a Fragment-scoped once listener is removed from sibling children
after its first delivery.

TLA tree/l3/fragment-refs/FragmentListeners.tla#ClickAccounting

### B3: Use caller-supplied children

The caller exercises registration, insertion, deletion, delivery,
once removal and unmount at zero exploration budget.

TLA tree/l3/fragment-refs/FragmentListenersCaller.tla#CallerProgress
TLA tree/l3/fragment-refs/FragmentListenersCaller.tla#CallerOutcome

## Sources

- COMMENTED B1 and B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3046@f732f2ad70f3` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3894@f732f2ad70f3`.
- TESTED B1, `Test packages/react-dom/src/__tests__/ReactDOMFragmentRefs-test.js "adds an event listener to a newly added child"`.
- DERIVED B3 from the imported ref and listener actions.

## Invariants

- INV-REFS checks attachment and cleared ref state. TLA tree/l3/fragment-refs/FragmentListeners.tla#LiveAttachment

## Model

`FragmentListeners` uses `RefsContract` for attachment and
detachment and tracks the listener's bound host children.

## Rulings

R-145 records the finite profiles. The profile leaves focus,
measurement, observer, portal and visibility operations outside
the checked listener word.

## Verification and completion

Check both configurations, the zero-budget caller and the mutants.
Replay on the pinned and published DOM build in both modes.
