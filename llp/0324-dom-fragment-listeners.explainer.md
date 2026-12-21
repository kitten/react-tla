# DOM Fragment ref and listener lifetime

**Type:** Explainer
**Status:** Active
**Systems:** React DOM Fragment instances with Fragment refs enabled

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

For the single registration and direct dispatch in this model,
`Click(child)` sets `called'` from membership in `bound`.
`ClickAccounting` checks that the delivered count increases by one
when `called` is true and stays at `prior` otherwise. A detached
child is absent from `bound`. The fixed caller also covers
consuming a Fragment-scoped once listener before the next sibling
dispatch.

TLA tree/l3/fragment-refs/FragmentListeners.tla#ClickAccounting

### B3: Use caller-supplied children

The fixed caller exercises registration, insertion, deletion, explicit
removal, once delivery and unmount at zero exploration budget with
empty child and option alphabets. `CallerProgress` checks that the
next word step can advance while `pos < 13`. It checks that the removed
child returns before both children receive the once registration and
that detached and post-once clicks record a missed delivery. `CallerOutcome` checks
cumulative counts at positions 4, 6, 7, 11 and 12, checks registration
is cleared at position 11, and checks the ref is cleared at position 13.

All successors must follow the fixed sequence of live children.
Each click records the prior count and the expected delivery or miss.
The listener must be removed explicitly, reinstalled for both live
children, and consumed by the first once delivery. A second path that
silently skips an ignored click is rejected.

TLA tree/l3/fragment-refs/FragmentListenersCaller.tla#CallerProgress
TLA tree/l3/fragment-refs/FragmentListenersCaller.tla#CallerOutcome

## Sources

- COMMENTED B1 and B2, `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3046@f732f2ad70f3` and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:3894@f732f2ad70f3`.
- TESTED B1, `Test packages/react-dom/src/__tests__/ReactDOMFragmentRefs-test.js "adds an event listener to a newly added child"`.
- DERIVED B3 from the imported ref and listener actions.

## Invariants

- INV-REFS checks the bound child set equals the live set while registered and is empty otherwise. It also checks the held token while attached, and empty live children, no registration and a cleared token while detached. TLA tree/l3/fragment-refs/FragmentListeners.tla#LiveAttachment

## Model

`Mount` and `Unmount` use the object-ref actions of `RefsContract`
with a single abstract instance. Other steps preserve the ref variables.
`Register` sets `bound` to `live`; `Insert` and `Delete` update the
sets in parallel while registered. `Remove`, once delivery and
`Unmount` clear `bound` and registration. For every remaining turn each child has a click successor through
`Next`. Every click records the actual previous count and delivers
exactly when the child was bound. Once delivery consumes registration
and clears the bindings before the next click. Each turn spends one unit.
The check also requires each eligible mount, registration, insertion,
deletion, removal and unmount through the driver. Deleting a child
preserves registration. Only a click can change the delivery record.

The primary reaches both delivery branches with
`Mount(a), Register(FALSE), Click(a), Delete(a), Click(a)`. It can
also insert a second child and click it in four steps. In the
alternate, `Mount(other), Register(TRUE), Click(other), Click(other)`
reaches consumption and then no delivery, and a separate
mount/register/delete trace reaches deletion while registered.
The alternate's single child cannot witness sibling removal.
The caller mounts a, registers, inserts b, and dispatches on b;
it then deletes a and dispatches on the retained a node and live b.
After explicit removal it inserts a again, registers once, dispatches
on b and then a, and unmounts. The abstract name a is reused for the
new node. Both specifications permit stuttering with no fairness.

## Rulings

R-145 records the finite profiles. A library can use the checked
binding and count outcomes for a stable object ref and one native
listener over these direct children. Multiple registrations, nested
host topology, native propagation and reentrant delivery require
separate source and trace correspondence. [LLP 0416](0416-fragment-browser.explainer.md#b1)
adds abort, focus, measurement, observer, portal and visibility
operations. The caller
unmounts after once consumption. In a separate two-child JSDOM probe,
a live listener fired before full unmount and neither retained child
delivered a later click. The ref cleared in development and production
on the pin and React 19.3.1. The configured caller and replay retain
their existing word. R-256 checks full unmount with live registrations.

## Verification and completion

The accepted path visits positions 0 through 13, including the final
check of detachment after the last delivery.

Run `react-tla check --only FragmentListeners --only FragmentListeners.alt --only FragmentListenersCaller`.
The primary admits six operations over a and b, with either normal
or once registration. The alternate admits four operations over
other with once registration. The caller selects all thirteen actions
directly.

Run `NODE_ENV=development pnpm exec node kit/replay/core-api.mjs fragment-listeners main development mutation`.
Repeat for `release` and both modes. The fixture uses JSDOM and a
direct native event, checks object ref identity during insertion and
deletion, and constrains the five dispatch counts and final ref at
caller positions. A changed detached-node count disables completion
of the replay word. The replay observes the sibling dispatch after
once consumption, while the registration flag itself is a model field.

R-145's historical main run uses the archive and matching React
build named in [LLP 0325](0325-children-map-replacement.explainer.md#verification-and-completion).
The current build uses the SHA from `react.sha`. Build the matching
DOM target before replay if the full React build has not run.

<!-- Ruling records -->

## R-145

correspondence, finite verification. DOM FRAGMENT LISTENERS. Everystate exhausted 224
primary, 28 alternate and 14 zero-budget caller states. The primary
admits six operations over two children and normal and once
options. The alternate admits four operations over another child
and once registration. The controls include a skipped delivery, a fabricated count, an early budget reset and a disabled click. The retained
Fragment ref and native listener word replay on the DOM pin and
release in both modes. The caller checks that a detached node does
not deliver and once removes the listener before a sibling dispatch.
Other Fragment instance operations have no checked bound in this slice.
