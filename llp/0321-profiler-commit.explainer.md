# Profiler commit observations

**Type:** Explainer
**Status:** Active
**Systems:** React Profiler with one committed subtree

## Intent and status

The profile exposes callback phases and an ordered, nonnegative
timing projection on a mount and then an ordinary update.

## Behaviour

### B1: Notify in commit order

When profiling is enabled, publication precedes render and commit
notifications. A passive effect setup precedes the post-commit
notification in the checked word. Ordinary production builds in
this profile still run effects without the profiling callbacks.

TLA tree/l1/profiler/ProfilerCommit.tla#CallbackOrder

### B2: Label the phase and relate the timing fields

The first publication uses the mount phase. A later publication
uses the update phase. The reported start precedes or equals commit
time, and the modeled render duration is nonnegative.

TLA tree/l1/profiler/ProfilerCommit.tla#PhaseAndTiming

### B3: Allow a caller to supply commit attempts

The fixed caller drives a mount and update at zero explorer budget.

TLA tree/l1/profiler/ProfilerCommitCaller.tla#CallerProgress
TLA tree/l1/profiler/ProfilerCommitCaller.tla#CallerPhases

## Sources

- COMMENTED B1 and B2, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:933@f732f2ad70f3` and `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:995@f732f2ad70f3`.
- DERIVED B3 from the imported commit cycle.

## Invariants

The profiler phase observes the shared publication and effect windows.

## Model

`ProfilerCommit` uses `RenderCommitContract` for mutation, layout
and passive order. The runtime word induces a positive mock-clock
render interval and captures the reported phase and callback order.

## Rulings

R-142 records the finite bounds. DevTools remains optional under Q57.

## Verification and completion

Check both configurations, the caller, mutants, and both modes
on the pin and release. The replay rejects an unexpected notification.
