import { coreApiDirectories } from '../replay/core-api.mjs';

export const leafParents = {
  noop: [],
  hydration: ['fizz-hydration'],
  fizz: ['fizz-hydration'],
  'fizz-hydration': [],
  'dom-host': [],
  'dom-resources': [],
  'dom-singletons': [],
  'test-renderer': [],
  reconciler: ['render-commit', 'concurrent-updates', 'effects-refs', 'external-stores',
    'suspense-transitions', 'context-propagation', 'lanes-scheduler-work-loop', 'child-reconcile'],
  'lanes-scheduler-work-loop': ['lanes', 'scheduler', 'render-commit', 'concurrent-updates'],
  lanes: ['update-queue', 'concurrent-updates'],
  scheduler: [],
  'root-schedule': ['scheduler'],
  'render-phase': ['lanes', 'render-commit', 'concurrent-updates', 'strict-mode'],
  'commit-phase': ['render-phase', 'render-commit', 'effects-refs'],
  effects: ['commit-phase', 'render-commit', 'strict-mode', 'effects-refs'],
  'concurrent-updates': ['update-queue', 'lanes', 'render-phase'],
  'render-commit': ['render-phase', 'commit-phase', 'effects'],
  refs: ['commit-phase', 'effects-refs'],
  'effects-refs': ['effects', 'refs', 'commit-phase'],
  context: ['render-phase', 'context-propagation'],
  'context-propagation': ['context', 'render-commit', 'concurrent-updates'],
  'external-store': [],
  'external-stores': ['external-store', 'render-commit', 'concurrent-updates'],

  suspense: [],
  'suspense-transitions': ['suspense', 'transitions', 'render-commit'],
  transitions: [],
  activity: [],
  'child-reconcile': [],
  'strict-mode': ['render-phase', 'effects'],
  'error-boundaries': [],
  'class-components': ['update-queue', 'reconciler'],
  'core-api': ['child-reconcile', 'fizz-hydration', 'render-commit', 'root-schedule'],
  'update-queue': ['concurrent-updates'],
};

const leafDirectories = Object.fromEntries(Object.keys(leafParents).filter(leaf => !['dom-resources', 'dom-singletons'].includes(leaf))
  .map((leaf) => [`tree/${['render-commit', 'concurrent-updates', 'effects-refs', 'external-stores', 'suspense-transitions', 'context-propagation', 'lanes-scheduler-work-loop'].includes(leaf) ? 'l1' : ['noop', 'test-renderer', 'dom-host'].includes(leaf) ? 'l3' : ['fizz','fizz-hydration'].includes(leaf) ? 'l4' : leaf === 'reconciler' ? 'l2' : 'l0'}/${leaf === 'test-renderer' ? 'test' : leaf === 'dom-host' ? 'dom' : leaf}/`, leaf]));
const publicLeaves = {
  'public/contracts/ExternalStoreContract.tla': ['external-store', 'external-stores', 'suspense-transitions'],
  'public/contracts/SuspenseContract.tla': ['suspense', 'suspense-transitions', 'reconciler'],
  'public/contracts/TransitionsContract.tla': ['transitions', 'suspense-transitions', 'concurrent-updates', 'scheduler'],
  'public/contracts/SuspenseTransitionsContract.tla': ['suspense-transitions', 'suspense', 'transitions', 'reconciler'],
  'public/contracts/UpdateQueueContract.tla': ['update-queue', 'concurrent-updates', 'class-components', 'transitions', 'scheduler'],
  'public/contracts/StrictModeContract.tla': ['strict-mode', 'reconciler', 'suspense'],
  'public/contracts/RenderCommitContract.tla': ['render-commit', 'context-propagation', 'external-stores', 'lanes-scheduler-work-loop', 'reconciler', 'suspense-transitions', 'class-components', 'core-api'],
  'public/contracts/ReconcilerContract.tla': ['reconciler', 'lanes-scheduler-work-loop', 'class-components'],
  'public/contracts/ActivityContract.tla': ['activity', 'reconciler'],
  'public/contracts/MemoContract.tla': ['core-api'],
  'public/contracts/UseReducerContract.tla': ['core-api'],
  'public/environments/UpdateQueueEnvironment.tla': ['update-queue'],
  'public/environments/UpdateQueueClassSelection.tla': ['update-queue', 'concurrent-updates', 'scheduler'],
  'public/environments/SuspenseEnvironment.tla': ['suspense'],
  'public/environments/SuspenseTransitionsEnvironment.tla': ['suspense-transitions'],
  'public/environments/RootEnvironment.tla': ['reconciler'],
  'public/environments/StoreBoundaryEnvironment.tla': ['suspense'],
  'public/environments/CommitObservationEnvironment.tla': ['reconciler'],
  'public/environments/LifetimeEnvironment.tla': ['reconciler'],
  'public/environments/ResourceAttemptEnvironment.tla': ['suspense', 'suspense-transitions'],
  'public/environments/ActionQueueEnvironment.tla': ['concurrent-updates', 'transitions', 'scheduler'],
  'public/environments/SchedulerEnvironment.tla': ['scheduler'],
  'public/environments/CacheObservationEnvironment.tla': ['core-api'],
  'public/environments/HookObservationEnvironment.tla': ['core-api'],
  'public/environments/ExternalStoreEnvironment.tla': ['external-store'],
  'public/environments/StoreAttemptEnvironment.tla': ['external-store'],
  'public/environments/TransitionSchedule.tla': ['transitions'],
};
export function selectLeaves(paths) {
  const found = new Set();
  for (const path of paths) {
    const sharedBuild = ['scripts/build/run.sh', 'scripts/build/java-bin/java',
      'scripts/build/targets/helpers.sh', 'scripts/build/targets/react.sh'].includes(path);
    for (const [prefix, leaf] of Object.entries(leafDirectories)) {
      if (path.startsWith(prefix)) found.add(leaf);
    }
    if (Object.hasOwn(publicLeaves, path)) for (const leaf of publicLeaves[path]) found.add(leaf);
    if (coreApiDirectories.some(prefix => path.startsWith(prefix)) ||
        /^llp\/(?:031[5-9]|032[0-6]|033[2-6])-/.test(path) || path === 'kit/replay/core-api.mjs') found.add('core-api');
    if (/^tree\/(?:l0\/class-queue|l1\/class-lifecycle|l2\/class-reconciler)\//.test(path) ||
        /^llp\/031[1-4]-/.test(path)) found.add('class-components');
    if (path.startsWith('tree/l3/dom/') || path === 'scripts/build/targets/dom.sh') {
      found.add('dom-host');
      found.add('dom-resources');
      found.add('dom-singletons');
      found.add('hydration');
    }
    if (path === 'scripts/build/targets/fizz.sh' || path.startsWith('llp/0077-')) found.add('fizz');
    if (path.startsWith('llp/0076-') || path.startsWith('llp/0080-')) found.add('fizz-hydration');
    if (path === 'scripts/build/targets/test-renderer.sh') found.add('test-renderer');
    if (['kit/replay/explore.mjs', 'kit/replay/explore-shard.mjs'].includes(path)) found.add('update-queue');
    if (sharedBuild || path.startsWith('harness/') || ['kit/replay/run.mjs', 'kit/replay/pair-worker.mjs',
      'kit/adapter-protocol.mjs', 'kit/reporting/pairs.mjs', 'kit/replay/leaves.mjs', 'kit/replay/word-guards.mjs', 'kit/replay/capabilities.mjs',
      'kit/replay-validation.mjs', 'kit/host-replay.mjs'].includes(path)) {
      found.add('empty-root');
      for (const leaf of Object.keys(leafParents)) found.add(leaf);
    }
  }
  for (const leaf of [...found]) {
    for (const parent of leafParents[leaf] ?? []) found.add(parent);
  }
  if (leafParents.reconciler.some(leaf => found.has(leaf))) found.add('reconciler');
  if (found.has('update-queue') || found.has('reconciler')) found.add('class-components');
  if (['child-reconcile', 'class-components', 'fizz', 'hydration', 'render-commit', 'root-schedule', 'dom-host']
    .some(leaf => found.has(leaf))) found.add('core-api');
  return [...found];
}
