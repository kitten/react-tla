# Effect Event implementation publication

**Type:** Explainer
**Status:** Active
**Systems:** React client Effect Events at the pin

## Intent and status

An Effect Event wrapper dispatches through a shared implementation
binding. This profile follows one mounted hook across later render
attempts and mutation publication.

## Behaviour

### B1: Install an implementation through commit

Preparing a later implementation leaves the currently callable body
in place. A canceled attempt preserves that body. The new body
is available to an insertion effect in the checked mutation commit.

TLA tree/l1/effect-event/EffectEvent.tla#InstalledAtPublication

### B2: Reject invocation during render

An existing wrapper throws when called in render. Outside render,
it returns the result of the body installed at the time of the call.

TLA tree/l1/effect-event/EffectEvent.tla#Invocation

### B3: Distinguish the wrapper from the shared body

In the checked rerender a fresh wrapper is produced and the retained
wrapper calls the new body. The model uses attempt numbers to name
wrappers for each publication.

TLA tree/l1/effect-event/EffectEvent.tla#WrapperPublication

### B4: Admit a fixed caller word

An explicit caller prepares and cancels one body, then prepares and
publishes another. It checks render rejection and the old and new
results with zero exploration budget.

TLA tree/l1/effect-event/EffectEventCaller.tla#CallerProgress
TLA tree/l1/effect-event/EffectEventCaller.tla#CallerResults

## Sources

- COMMENTED B1, `Source packages/react-reconciler/src/ReactFiberCommitWork.js:2025@f732f2ad70f3`.
- COMMENTED B2 and B3, `Source packages/react-reconciler/src/ReactFiberHooks.js:2716@f732f2ad70f3`.
- TESTED B1, `Test packages/react-reconciler/src/__tests__/useEffectEvent-test.js "event handlers always see the latest committed value"`.
- DERIVED B4 from the imported actions.

## Invariants

- INV-ATOMIC relates the installed body to the published mutation frame. TLA tree/l1/effect-event/EffectEvent.tla#InstalledAtPublication

## Model

`EffectEvent` composes its pending implementation with
`RenderCommitContract`. The runtime replay waits on a suspended
descendant to observe an unfinished update.

## Rulings

R-137 records the finite profiles.

## Verification and completion

Check both budgets, the caller, and the isolated mutants. Replay
the suspended update at the pin and the release and reject premature
installation. The production diagnostic is React error 440.
