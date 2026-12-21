const hydration = 'HydrationEntry.tla';
const reflection = 'ReflectionEntry.tla';
export default [
  [hydration, 'ignore-current-activity-marker', 'CurrentCall', 'Boundary == target \\in {"suspense", "activity"}',
    'Boundary == target = "suspense" \\/ (target = "activity" /\\ method # Current)'],
  [hydration, 'ignore-continuous-activity-marker', 'ContinuousCall', 'Boundary == target \\in {"suspense", "activity"}',
    'Boundary == target = "suspense" \\/ (target = "activity" /\\ method # Continuous)'],
  [hydration, 'swap-hydration-markers', 'ContinuousCall', 'UNCHANGED <<method, target, priority>>',
    `UNCHANGED <<method, priority>> /\\ target' = IF target = "activity" THEN "suspense" ELSE IF target = "suspense" THEN "activity" ELSE target`],
  [hydration, 'drop-hydration-idle', 'CurrentCall', 'THEN {"Discrete", "Continuous", "Default", "Idle"}',
    'THEN {"Discrete", "Continuous", "Default"}'],
  [hydration, 'sync-skip-microtask', 'SynchronousCall', 'phase = "returned" -> "microtask"\n                  [] OTHER',
    'phase = "returned" -> IF method = Sync THEN "drained" ELSE "microtask"\n                  [] OTHER'],
  [hydration, 'leave-selective-idle', 'ContinuousCall', 'method = "baseline" -> 5', 'method \\in {"baseline", Continuous} -> 5'],
  [hydration, 'ignore-current-discrete', 'CurrentCall', '-> "microtask"\n    [] OTHER', '-> "drained"\n    [] OTHER'],
  [hydration, 'defer-root-hydration', 'SynchronousCall', 'method = Sync ->', 'method = Sync /\\ Boundary ->'],
  [reflection, 'change-reflection-source', 'CurrentTree', 'UNCHANGED main',
    `main' = IF phase = "updated" THEN ~main ELSE main`],
  [reflection, 'miss-reflection-removal', 'CurrentTree', 'Step("updated", "removed"', 'Step("updated", "gone"'],
  [reflection, 'mislabel-discrete', 'Constants', 'levels |-> <<0, 2,', 'levels |-> <<0, 1,'],
  [reflection, 'retain-stale-alternate', 'CurrentTree', 'Current(2)', 'Current(1)'],
  [reflection, 'walk-below-host', 'FragmentTraversal', 'shallow |-> Roots', 'shallow |-> Deep'],
  [reflection, 'compare-unrelated-fragment-host', 'FragmentOrder', 'containing |-> <<TRUE, TRUE>>', 'containing |-> <<TRUE, FALSE>>'],
].map(([file, name, property, find, replace]) => ({file, name, property, find, replace}));
