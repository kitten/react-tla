const hydration = 'HydrationEntry.tla';
const reflection = 'ReflectionEntry.tla';
export default [
  [hydration, 'leave-selective-idle', 'ContinuousCall', 'method = "baseline" -> 5', 'method \\in {"baseline", Continuous} -> 5'],
  [hydration, 'ignore-current-discrete', 'CurrentCall', '-> "microtask"\n    [] OTHER', '-> "drained"\n    [] OTHER'],
  [hydration, 'defer-root-hydration', 'SynchronousCall', 'method = Sync ->', 'method = Sync /\\ Boundary ->'],
  [reflection, 'mislabel-discrete', 'Constants', 'levels |-> <<0, 2,', 'levels |-> <<0, 1,'],
  [reflection, 'retain-stale-alternate', 'CurrentTree', 'Current(2)', 'Current(1)'],
  [reflection, 'walk-below-host', 'FragmentTraversal', 'shallow |-> Roots', 'shallow |-> Deep'],
  [reflection, 'compare-unrelated-fragment-host', 'FragmentOrder', 'containing |-> <<TRUE, TRUE>>', 'containing |-> <<TRUE, FALSE>>'],
].map(([file, name, property, find, replace]) => ({file, name, property, find, replace}));
