import assert from 'node:assert/strict';
import { moduleCode } from './module-code.mjs';
import { normalizeDeclaredPremises } from './declared-premises.mjs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesUnder, moduleImports, moduleIndex, read } from '../scripts/specs.mjs';

export const publicRoot = fileURLToPath(new URL('.', import.meta.url));
export const library = fileURLToPath(new URL('../tree/l5/library-contracts/', import.meta.url));
export const tree = fileURLToPath(new URL('../tree/', import.meta.url));
export const contracts = Object.freeze({
  ExternalStoresContract: Object.freeze(['l1/external-stores', Object.freeze(['Init', 'Coherent', 'Publish', 'Behavior'])]),
  EffectsRefsContract: Object.freeze(['l1/effects-refs', Object.freeze(['Init', 'Publish', 'Finish', 'Behavior'])]),
  ContextPropagationContract: Object.freeze(['l1/context-propagation', Object.freeze(['Init', 'Consistent', 'Publish'])]),
  CommitPhaseContract: Object.freeze(['l0/commit-phase', Object.freeze(['Init', 'Begin', 'Mutate', 'Layout', 'Flush', 'Behavior'])]),
  ChildrenContract: Object.freeze(['l0/children-traversal', Object.freeze(['Leaf', 'Collection', 'Visit', 'ToArray', 'Only'])]),
  ActivityContract: Object.freeze(['../public/contracts', Object.freeze(['Display', 'Effects', 'Retain', 'Lifetime'])]),
  MemoContract: Object.freeze(['../public/contracts', Object.freeze(['CanBailOut', 'Props'])]),
  UseReducerContract: Object.freeze(['../public/contracts', Object.freeze(['Mount', 'Dispatch'])]),
  ChildReconcileContract: Object.freeze(['l0/child-reconcile', Object.freeze(['Event', 'SiblingList', 'Ordered', 'Continuity', 'Removal', 'Allows', 'Offer'])]),
  ContextContract: Object.freeze(['l0/context', Object.freeze(['Init', 'Place', 'Publish', 'ReadsNearest', 'OneCommitOneValue', 'ContextsDoNotInterfere', 'ChangedValueReachesConsumers', 'UnchangedKeepsReading', 'OracleNearest', 'Expected'])]),
  EffectsContract: Object.freeze(['l0/effects', Object.freeze(['Init', 'Place', 'Mount', 'Update', 'Passive', 'Unmount', 'MountRunsSetup', 'EqualDepsSkip', 'CleanupThenSetup'])]),
  RefsContract: Object.freeze(['l0/refs', Object.freeze(['Init', 'Attach', 'Detach', 'Retarget', 'ReplaceHandle', 'CleanupBeforeAttach', 'HandleOnlyWhileAttached', 'DetachedNotCurrent'])]),
  ErrorBoundariesContract: Object.freeze(['l0/error-boundaries', Object.freeze(['Event', 'Handler', 'Allows', 'Offer', 'Fault', 'Recovery', 'Reset'])]),
  HydrationContract: Object.freeze(['l0/hydration', Object.freeze(['Initial', 'Request', 'Allows', 'Change', 'Offer'])]),
  RenderPhaseContract: Object.freeze(['l0/render-phase', Object.freeze(['Init', 'SetYield', 'Start', 'Begin', 'Complete', 'Yield', 'Resume', 'Unwind', 'Restart', 'Behavior', 'WholeTreeOrNothing', 'RecordedWalkIsComplete', 'PausedWalkIsResumable', 'UnwoundRecordsNothing', 'SyncDoesNotYield'])]),
  ExternalStoreContract: Object.freeze(['../public/contracts', Object.freeze(['Request', 'Reads', 'NoSubscription', 'Unreadable', 'Changed', 'Replace', 'Review', 'Reading', 'Listening', 'Checking', 'Reviewing', 'Idle', 'Allows', 'Init', 'Offer', 'Projected', 'Hydrated'])]),
  SuspenseContract: Object.freeze(['../public/contracts', Object.freeze(['Content', 'ShowContent', 'Empty', 'Placeholder', 'Event', 'ShowFallback', 'Allows', 'Outcome'])]),
  TransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Pending', 'Deferred', 'Optimistic', 'ActionStart', 'ActionView', 'ActionFailure', 'Scope'])]),
  SuspenseTransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Allows', 'Frame', 'Empty', 'Init', 'Publish'])]),
  UpdateQueueContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Submit', 'Publish', 'Calculate', 'AcknowledgeNoops', 'Behavior'])]),
  StrictModeContract: Object.freeze(['../public/contracts', Object.freeze(['Event', 'Allows', 'Ordered', 'Offer', 'NoWindow', 'Window', 'Follows', 'LayoutWrite', 'Resubscribe', 'TwoReaders', 'RenderWrite'])]),
  RenderCommitContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Event', 'Begin', 'Mutation', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
  ReconcilerContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Request', 'Publication', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
});
export const environments = Object.freeze({
  ResourceAttemptEnvironment: Object.freeze(['../public/environments', Object.freeze(['Ticket', 'Replaces', 'Wake', 'Terminal', 'Cohort', 'Fallback'])]),
  HookObservationEnvironment: Object.freeze(['../public/environments', Object.freeze(['Mount', 'Value', 'Published', 'Entered', 'StableDispatch'])]),
  LifetimeEnvironment: Object.freeze(['../public/environments', Object.freeze(['NoKey', 'Key', 'Hole', 'Child', 'Frame', 'Live', 'Retirement', 'Step', 'History', 'Boundary'])]),
  CommitObservationEnvironment: Object.freeze(['../public/environments', Object.freeze(['StoreRefresh', 'Callbacks', 'CoordinatedReveal', 'StrictWord'])]),
  ActionQueueEnvironment: Object.freeze(['../public/environments', Object.freeze(['Request', 'Receipt', 'OptimisticView', 'Start', 'Resolve', 'Reject', 'View', 'ActionWord'])]),
  StoreAttemptEnvironment: Object.freeze(['../public/environments', Object.freeze(['Sample', 'Review', 'Publication', 'Listeners', 'Drain'])]),
  UpdateQueueEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'Sync', 'ValidClasses', 'Classes', 'Init', 'SubmitUrgent', 'SubmitDeferred',
    'Calculate', 'Publish', 'PublishAny', 'AcknowledgeNoops', 'Drain', 'Quiescent', 'Behavior',
  ])]),
  UpdateQueueClassSelection: Object.freeze(['../public/environments', Object.freeze([
    'Sync', 'ValidClasses', 'Classes', 'OutstandingClasses', 'AdmissibleSelection',
    'Init', 'SubmitUrgent', 'SubmitDeferred', 'Calculate', 'AcknowledgeNoops',
    'Reserve', 'ReserveAny', 'Abort', 'Publish', 'Quiescent', 'Behavior',
  ])]),
  SuspenseEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'Empty', 'FallbackOf', 'Init', 'Suspend', 'Settle',
    'Invalidate', 'ShowFallback', 'Reveal', 'Step', 'Settled',
  ])]),
  SuspenseTransitionsEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'Empty', 'Init', 'StartUrgent', 'StartTransition', 'Settle',
    'PublishPreview', 'PublishFallback', 'PublishResult', 'Quiescent',
  ])]),
  ExternalStoreEnvironment: Object.freeze(['../public/environments', Object.freeze(['Init', 'Read', 'ReadSync', 'Listen', 'Notify', 'Refresh', 'Review', 'Publish', 'Detach', 'Quiescent'])]),
  StoreBoundaryEnvironment: Object.freeze(['../public/environments', Object.freeze(['Settled', 'Publication', 'Replay'])]),
  TransitionSchedule: Object.freeze(['../public/environments', Object.freeze(['PendingFrame', 'FairDrain', 'Progress'])]),
  RootEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'LastAppliedId', 'TokenFor', 'FrameFor', 'Init', 'Submit',
    'Publish', 'RunLayout', 'RunPassive', 'RunPaint', 'Quiescent', 'Behavior',
  ])]),
});
const standard = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets']);
const admitted = name => (Object.hasOwn(contracts, name)
  ? contracts[name]
  : Object.hasOwn(environments, name) ? environments[name] : null);

function dependencyHint(name) {
  return name === 'UseReducerBailout'
    ? '. For audited reducer equivalence, use UseReducerContract!Mount and !Dispatch (react-tla/contracts/use-reducer.tla).'
    : '';
}

const namedInstance = /\b(\w+)\s*==\s*INSTANCE\s+(\w+)/g;

export function checkPublicBoundary(target = library) {
  const index = moduleIndex(tree);
  const files = Array.isArray(target)
    ? target
    : filesUnder(target).filter(file => file.endsWith('.tla'));
  const local = new Map();
  for (const file of files) {
    const name = basename(file, '.tla');
    assert.ok(!local.has(name), `Duplicate local module: ${name}`);
    assert.ok(!Object.hasOwn(contracts, name), `Local module shadows public contract: ${name}`);
    if (Object.hasOwn(environments, name)) {
      const canonical = resolve(tree, environments[name][0], `${name}.tla`);
      assert.equal(resolve(file), canonical, `Local module shadows public environment: ${name}`);
    }
    local.set(name, file);
  }
  const seen = new Set();

  function check(name) {
    if (standard.has(name) || seen.has(name)) return;
    seen.add(name);
    const entry = admitted(name);
    assert.ok(local.has(name) || Boolean(entry), `Non-public dependency: ${name}${dependencyHint(name)}`);
    let source;
    if (local.has(name)) {
      const file = resolve(local.get(name));
      const directory = relative(tree, dirname(file));
      if (directory === '' || (directory !== '..' && !directory.startsWith('..' + sep) && !isAbsolute(directory))) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      } else if (dirname(file).startsWith(resolve(publicRoot) + sep) || dirname(file) === resolve(publicRoot)) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      }
      source = read(file);
    } else {
      const directory = entry[0];
      assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      source = read(resolve(tree, directory, name + '.tla'));
    }
    const definitions = moduleCode(source);
    for (const dependency of moduleImports(definitions)) {
      // The render and commit explorers use TLC's Permutations internally.
      if (['RenderPhaseContract', 'CommitPhaseContract'].includes(name) && dependency === 'TLC') continue;
      check(dependency);
    }
    if (!local.has(name)) return;

    const vocabulary = definitions.replace(namedInstance, (declaration, alias, targetModule) =>
      targetModule === 'ReconcilerContract' ? alias : declaration);
    assert.doesNotMatch(vocabulary, /\b(?:fibers?\w*|\w*Lanes?|reconciler\w*|workInProgress\w*|effectLists?|alternates?|hostConfig)\b/i,
      `Internal vocabulary in ${name}`);
    for (const [, alias, targetModule] of definitions.matchAll(namedInstance)) {
      const allowed = admitted(targetModule);
      assert.ok(allowed, `Unexpected instance target: ${targetModule}${dependencyHint(targetModule)}`);
      for (const [, operator] of definitions.matchAll(new RegExp(`\\b${alias}\\s*!\\s*(\\w+)`, 'g'))) {
        assert.ok(allowed[1].includes(operator),
          `Non-public relation: ${targetModule}!${operator}. Public relations: ${allowed[1].join(', ')}`);
      }
    }
    const withoutNamedInstances = definitions.replace(namedInstance, '');
    for (const imported of moduleImports(withoutNamedInstances)) {
      assert.ok(!admitted(imported), `Use a named public instance: ${imported}`);
    }
  }
  for (const name of local.keys()) check(name);
  return { modules: local.size, assumptions: [...seen].filter(name => Object.hasOwn(contracts, name)).sort() };
}

const updateQueueTargets = new Set([
  'UpdateQueueContract',
  'UpdateQueueEnvironment',
  'UpdateQueueClassSelection',
]);

export function auditPublicBoundary(target = library, options = {}) {
  const boundary = checkPublicBoundary(target);
  const declared = normalizeDeclaredPremises(options?.declaredPremises);
  const files = Array.isArray(target)
    ? target
    : filesUnder(target).filter(file => file.endsWith('.tla'));

  const localSources = new Map();
  const localImports = new Map();
  for (const file of files) {
    const name = basename(file, '.tla');
    const definitions = moduleCode(read(file));
    localSources.set(name, definitions);
  }
  for (const [name, definitions] of localSources) {
    localImports.set(
      name,
      new Set(moduleImports(definitions).filter(dep => localSources.has(dep) && dep !== name)),
    );
  }

  function referencingLocalModules(declaring) {
    const group = new Set([declaring]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const [mod, deps] of localImports) {
        if (!group.has(mod) && [...deps].some(dep => group.has(dep))) {
          group.add(mod);
          changed = true;
        }
      }
    }
    return group;
  }

  const missingWindowModules = new Set();
  const missingCalculateModules = new Set();
  const missingCalculateTargets = new Set();
  const missingAcknowledgeModules = new Set();
  const missingAcknowledgeTargets = new Set();
  const drainOnlyModules = new Set();
  const callerChosenClassSets = new Set();
  const callerChosenReservation = new Set();

  for (const [name, definitions] of localSources) {
    const scope = referencingLocalModules(name);
    for (const [, alias, targetModule] of definitions.matchAll(namedInstance)) {
      const references = operator => {
        const pattern = new RegExp(`\\b${alias}\\s*!\\s*${operator}(?![\\w'])`);
        return [...scope].some(mod => pattern.test(localSources.get(mod)));
      };
      if (targetModule === 'StrictModeContract' && !references('Window')) {
        const residual = ['LayoutWrite', 'Resubscribe', 'TwoReaders', 'RenderWrite'].some(references);
        const mount = ['Event', 'Allows', 'Ordered', 'Offer', 'NoWindow', 'Follows'].some(references);
        if (!residual || mount) missingWindowModules.add(name);
      }
      if (!updateQueueTargets.has(targetModule)) continue;
      if (targetModule === 'UpdateQueueEnvironment' && !references('PublishAny')) {
        if (references('Publish')) callerChosenClassSets.add(name);
        else if (references('Drain')) drainOnlyModules.add(name);
      }
      if (targetModule === 'UpdateQueueClassSelection' && references('Reserve') && !references('ReserveAny')) {
        callerChosenReservation.add(name);
      }
      if (!references('Calculate')) {
        missingCalculateModules.add(name);
        missingCalculateTargets.add(targetModule);
      }
      if (!references('AcknowledgeNoops')) {
        missingAcknowledgeModules.add(name);
        missingAcknowledgeTargets.add(targetModule);
      }
    }
  }

  const requiredPremises = [];
  if (missingWindowModules.size > 0 && !declared.has('noReplayWindowWrites')) {
    requiredPremises.push({
      id: 'noReplayWindowWrites',
      operator: 'Window',
      modules: [...missingWindowModules].sort(),
      contracts: ['StrictModeContract'],
      rule: 'LLP 0002 Rule 5',
      ref: '0024#b5',
      reason: 'Model store writes during Strict Mode mount replay with Window or declare noReplayWindowWrites.',
    });
  }
  if (missingCalculateModules.size > 0 && !declared.has('noRenderAdjustments')) {
    requiredPremises.push({
      id: 'noRenderAdjustments',
      operator: 'Calculate',
      modules: [...missingCalculateModules].sort(),
      contracts: [...missingCalculateTargets].sort(),
      rule: 'LLP 0002 Rule 5',
      ref: '0010#b6',
      reason: 'Consumer instantiates UpdateQueueContract or an UpdateQueue environment without calling Calculate; model Calculate or declare noRenderAdjustments.',
    });
  }
  if (missingAcknowledgeModules.size > 0 && !declared.has('noFinishedIdentityNoops')) {
    requiredPremises.push({
      id: 'noFinishedIdentityNoops',
      operator: 'AcknowledgeNoops',
      modules: [...missingAcknowledgeModules].sort(),
      contracts: [...missingAcknowledgeTargets].sort(),
      rule: 'LLP 0002 Rule 5',
      ref: '0010#b2',
      reason: 'Consumer instantiates UpdateQueueContract or an UpdateQueue environment without calling AcknowledgeNoops; model AcknowledgeNoops or declare noFinishedIdentityNoops.',
    });
  }

  if (drainOnlyModules.size > 0 && !declared.has('drainedProjectionOnly')) {
    requiredPremises.push({
      id: 'drainedProjectionOnly',
      operator: 'Publish',
      modules: [...drainOnlyModules].sort(),
      contracts: ['UpdateQueueEnvironment'],
      rule: 'LLP 0002 Rule 3',
      ref: '0005#b6',
      reason: 'Consumer references UpdateQueueEnvironment!Drain without Publish or PublishAny. Model publication choices or declare drainedProjectionOnly and use the drained projection.',
    });
  }
  if (callerChosenClassSets.size > 0 && !declared.has('callerChosenClassSets')) {
    requiredPremises.push({
      id: 'callerChosenClassSets',
      operator: 'PublishAny',
      modules: [...callerChosenClassSets].sort(),
      contracts: ['UpdateQueueEnvironment'],
      rule: 'LLP 0002 Rule 3',
      ref: '0010#b7',
      reason: 'Consumer references UpdateQueueEnvironment!Publish without PublishAny. Use PublishAny or declare callerChosenClassSets to limit the claim to the chosen publication class sets.',
    });
  }
  if (callerChosenReservation.size > 0 && !declared.has('callerChosenReservation')) {
    requiredPremises.push({
      id: 'callerChosenReservation',
      operator: 'ReserveAny',
      modules: [...callerChosenReservation].sort(),
      contracts: ['UpdateQueueClassSelection'],
      rule: 'LLP 0002 Rule 3',
      ref: '0010#b9',
      reason: 'Consumer references UpdateQueueClassSelection!Reserve without ReserveAny. Use ReserveAny or declare callerChosenReservation to limit the claim to the chosen reservations.',
    });
  }

  const notices = [];
  // An application of one checked environment inherits its internal
  // coupling. Mixing it with other interfaces still needs a premise.
  const interfaces = [...localSources.values()].flatMap(source =>
    moduleImports(source).filter(name => admitted(name)));
  const joint = interfaces.length === 1 &&
    ['StoreBoundaryEnvironment', 'TransitionSchedule'].includes(interfaces[0]);
  if (boundary.assumptions.length > 1 && !joint) {
    notices.push({
      id: 'multiContractComposition',
      contracts: boundary.assumptions,
      declared: declared.has('multiContractComposition'),
      reason: 'Consumer composes multiple public contracts without a joint React scheduling contract; state and justify the cross-contract coupling premise explicitly.',
    });
  }

  return {
    modules: boundary.modules,
    assumptions: boundary.assumptions,
    requiredPremises,
    declaredPremises: [...declared].sort(),
    notices,
  };
}
