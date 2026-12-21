import assert from 'node:assert/strict';
import { jointGroups, jointProfile, jointBinding } from '../composition/joint-profiles.mjs';
export { jointGroups, jointProfile };
import {
  compositionBlocker,
  compatibleConfig,
  profileConfigs,
} from '../composition/composition-audit.mjs';
import { moduleCode } from './module-code.mjs';
import { normalizeDeclaredPremises } from './declared-premises.mjs';
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  filesUnder,
  moduleImports,
  moduleLibraries,
  moduleIndex,
  read,
} from '../checker/specs.mjs';

export const publicRoot = fileURLToPath(new URL('../../public/', import.meta.url));
export const library = fileURLToPath(new URL('../../tree/l5/library-contracts/', import.meta.url));
export const tree = fileURLToPath(new URL('../../tree/', import.meta.url));
export const contracts = Object.freeze({
  DOMHostContract: Object.freeze([
    'l3/dom',
    Object.freeze(['Start', 'Control', 'Edge', 'Create', 'Write', 'Surface', 'Allows', 'Offer']),
  ]),
  DOMDispatchContract: Object.freeze([
    'l3/dom/events',
    Object.freeze(['Route', 'Handlers', 'AllowedAfterStop']),
  ]),
  DOMEventPriorityContract: Object.freeze([
    'l3/dom/events',
    Object.freeze(['Classify', 'UpdateClass']),
  ]),
  FizzStreamContract: Object.freeze([
    'l4/fizz',
    Object.freeze(['Initial', 'Event', 'Signal', 'Allows', 'Offer', 'Terminal', 'Successful']),
  ]),
  FabricSurfaceContract: Object.freeze(['l4/fabric', Object.freeze(['Snapshot', 'Replace'])]),
  FlightTransportContract: Object.freeze([
    '../public/contracts',
    Object.freeze([
      'Initial',
      'Reserve',
      'Publish',
      'Feed',
      'ReadRoot',
      'Demand',
      'Finish',
      'Again',
      'Alphabet',
      'Offer',
      'View',
      'Complete',
      'Tree',
      'Ready',
    ]),
  ]),
  ExternalStoresContract: Object.freeze([
    'l1/external-stores',
    Object.freeze(['Init', 'Coherent', 'Publish', 'Behavior']),
  ]),
  EffectsRefsContract: Object.freeze([
    'l1/effects-refs',
    Object.freeze(['Init', 'Publish', 'Finish', 'Behavior']),
  ]),
  ContextPropagationContract: Object.freeze([
    'l1/context-propagation',
    Object.freeze(['Init', 'Consistent', 'Publish']),
  ]),
  CommitPhaseContract: Object.freeze([
    'l0/commit-phase',
    Object.freeze(['Init', 'Begin', 'Mutate', 'Layout', 'Flush', 'Behavior']),
  ]),
  ChildrenContract: Object.freeze([
    'l0/children-traversal',
    Object.freeze(['Leaf', 'Collection', 'Visit', 'ToArray', 'Only']),
  ]),
  ActivityContract: Object.freeze([
    '../public/contracts',
    Object.freeze(['Display', 'Effects', 'Retain', 'Lifetime']),
  ]),
  MemoContract: Object.freeze(['../public/contracts', Object.freeze(['CanBailOut', 'Props'])]),
  UseReducerContract: Object.freeze(['../public/contracts', Object.freeze(['Mount', 'Dispatch'])]),
  ChildReconcileContract: Object.freeze([
    'l0/child-reconcile',
    Object.freeze(['Event', 'SiblingList', 'Ordered', 'Continuity', 'Removal', 'Allows', 'Offer']),
  ]),
  ContextContract: Object.freeze([
    'l0/context',
    Object.freeze([
      'Init',
      'Place',
      'Publish',
      'ReadsNearest',
      'OneCommitOneValue',
      'ContextsDoNotInterfere',
      'ChangedValueReachesConsumers',
      'UnchangedKeepsReading',
      'OracleNearest',
      'Expected',
    ]),
  ]),
  EffectsContract: Object.freeze([
    'l0/effects',
    Object.freeze([
      'Init',
      'Place',
      'Mount',
      'Update',
      'Passive',
      'Unmount',
      'MountRunsSetup',
      'EqualDepsSkip',
      'CleanupThenSetup',
    ]),
  ]),
  RefsContract: Object.freeze([
    'l0/refs',
    Object.freeze([
      'Init',
      'Attach',
      'Detach',
      'Retarget',
      'ReplaceHandle',
      'CleanupBeforeAttach',
      'HandleOnlyWhileAttached',
      'DetachedNotCurrent',
    ]),
  ]),
  ErrorBoundariesContract: Object.freeze([
    'l0/error-boundaries',
    Object.freeze(['Event', 'Handler', 'Allows', 'Offer', 'Fault', 'Recovery', 'Reset']),
  ]),
  HydrationContract: Object.freeze([
    'l0/hydration',
    Object.freeze(['Initial', 'Request', 'Allows', 'Change', 'Offer']),
  ]),
  RenderPhaseContract: Object.freeze([
    'l0/render-phase',
    Object.freeze([
      'Init',
      'SetYield',
      'Start',
      'Begin',
      'Complete',
      'Yield',
      'Resume',
      'Unwind',
      'Restart',
      'Behavior',
      'WholeTreeOrNothing',
      'RecordedWalkIsComplete',
      'PausedWalkIsResumable',
      'UnwoundRecordsNothing',
      'SyncDoesNotYield',
    ]),
  ]),
  ExternalStoreContract: Object.freeze([
    '../public/contracts',
    Object.freeze([
      'Request',
      'Reads',
      'NoSubscription',
      'Unreadable',
      'Changed',
      'Replace',
      'Review',
      'Reading',
      'Listening',
      'Checking',
      'Reviewing',
      'Idle',
      'Allows',
      'Init',
      'Offer',
      'Projected',
      'Hydrated',
    ]),
  ]),
  SuspenseContract: Object.freeze([
    '../public/contracts',
    Object.freeze([
      'Content',
      'ShowContent',
      'Empty',
      'Placeholder',
      'Event',
      'ShowFallback',
      'Allows',
      'Outcome',
    ]),
  ]),
  TransitionsContract: Object.freeze([
    '../public/contracts',
    Object.freeze([
      'Pending',
      'Deferred',
      'Optimistic',
      'ActionStart',
      'ActionView',
      'ActionFailure',
      'Scope',
    ]),
  ]),
  SuspenseTransitionsContract: Object.freeze([
    '../public/contracts',
    Object.freeze(['Allows', 'Frame', 'Empty', 'Init', 'Publish']),
  ]),
  UpdateQueueContract: Object.freeze([
    '../public/contracts',
    Object.freeze(['Init', 'Submit', 'Publish', 'Calculate', 'AcknowledgeNoops', 'Behavior']),
  ]),
  StrictModeContract: Object.freeze([
    '../public/contracts',
    Object.freeze([
      'Event',
      'Allows',
      'Ordered',
      'Offer',
      'NoWindow',
      'Window',
      'Follows',
      'LayoutWrite',
      'Resubscribe',
      'TwoReaders',
      'RenderWrite',
    ]),
  ]),
  RenderCommitContract: Object.freeze([
    '../public/contracts',
    Object.freeze(['Init', 'Event', 'Begin', 'Mutation', 'Layout', 'Passive', 'Paint', 'Behavior']),
  ]),
  ReconcilerContract: Object.freeze([
    '../public/contracts',
    Object.freeze(['Init', 'Request', 'Publication', 'Layout', 'Passive', 'Paint', 'Behavior']),
  ]),
});
export const environments = Object.freeze({
  CacheObservationEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['Reuse', 'RefCell', 'Discard', 'Restore', 'Compare', 'ComparatorFault']),
  ]),
  SchedulerEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'RootChoice',
      'Transfer',
      'Preemption',
      'RootTurn',
      'TaskStart',
      'Continuation',
      'FairService',
      'Progress',
    ]),
  ]),
  ResourceAttemptEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['Ticket', 'Replaces', 'Wake', 'Terminal', 'Cohort', 'Fallback']),
  ]),
  HookObservationEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['Mount', 'Value', 'Published', 'Entered', 'StableDispatch']),
  ]),
  LifetimeEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'NoKey',
      'Key',
      'Hole',
      'Child',
      'Frame',
      'Live',
      'Retirement',
      'Step',
      'History',
      'Boundary',
    ]),
  ]),
  CommitObservationEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['StoreRefresh', 'Callbacks', 'CoordinatedReveal', 'StrictWord']),
  ]),
  ActionQueueEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'Request',
      'Receipt',
      'OptimisticView',
      'Start',
      'Resolve',
      'Reject',
      'View',
      'ActionWord',
    ]),
  ]),
  StoreAttemptEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['Sample', 'Review', 'Publication', 'Listeners', 'Drain']),
  ]),
  UpdateQueueEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'Sync',
      'ValidClasses',
      'Classes',
      'Init',
      'SubmitUrgent',
      'SubmitDeferred',
      'Calculate',
      'Publish',
      'PublishAny',
      'AcknowledgeNoops',
      'Drain',
      'Quiescent',
      'Behavior',
    ]),
  ]),
  UpdateQueueClassSelection: Object.freeze([
    '../public/environments',
    Object.freeze([
      'Sync',
      'ValidClasses',
      'Classes',
      'OutstandingClasses',
      'AdmissibleSelection',
      'Init',
      'SubmitUrgent',
      'SubmitDeferred',
      'Calculate',
      'AcknowledgeNoops',
      'Reserve',
      'ReserveAny',
      'Abort',
      'Publish',
      'Quiescent',
      'Behavior',
    ]),
  ]),
  SuspenseEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'ValidBounds',
      'Empty',
      'FallbackOf',
      'Init',
      'Suspend',
      'Settle',
      'Invalidate',
      'ShowFallback',
      'Reveal',
      'Step',
      'Settled',
    ]),
  ]),
  SuspenseTransitionsEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'ValidBounds',
      'Empty',
      'Init',
      'StartUrgent',
      'StartTransition',
      'Settle',
      'PublishPreview',
      'PublishFallback',
      'PublishResult',
      'Quiescent',
    ]),
  ]),
  ExternalStoreEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'Init',
      'Read',
      'ReadSync',
      'Listen',
      'Notify',
      'Refresh',
      'Review',
      'Publish',
      'Detach',
      'Quiescent',
    ]),
  ]),
  StoreBoundaryEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze(['Settled', 'Publication', 'Replay']),
  ]),
  TransitionSchedule: Object.freeze([
    '../public/environments',
    Object.freeze(['PendingFrame', 'FairDrain', 'Progress']),
  ]),
  RootEnvironment: Object.freeze([
    '../public/environments',
    Object.freeze([
      'ValidBounds',
      'LastAppliedId',
      'TokenFor',
      'FrameFor',
      'Init',
      'Submit',
      'Publish',
      'RunLayout',
      'RunPassive',
      'RunPaint',
      'Quiescent',
      'Behavior',
    ]),
  ]),
});
const projectionScopes = {
  DOMHostContract: ['0073#model', 'settledDOMContainer'],
  DOMDispatchContract: ['0308#model', 'suppliedDispatchPath'],
  DOMEventPriorityContract: ['0309#model', 'isolatedDOMRequest'],
  FizzStreamContract: ['0077#model', 'logicalNodeStream'],
  FabricSurfaceContract: ['0301#model', 'directSurfaceChildren'],
  FlightTransportContract: [
    '0093#b4',
    'flightIndependentStrings flightRowDelivery flightDemandProgress',
  ],
};
// @ref LLP 0455#b3, LLP 0456#b4
export const operatorPremises = Object.freeze({
  ...Object.fromEntries(
    Object.entries(projectionScopes).map(([name, [, ids]]) => [
      name,
      Object.freeze(Object.fromEntries(contracts[name][1].map(op => [op, ids]))),
    ]),
  ),
  CacheObservationEnvironment: Object.freeze({
    Reuse: 'cacheStableInputs',
    RefCell: 'cacheStableInputs',
    Discard: 'cacheStableInputs',
    Restore: 'cacheStableInputs',
    Compare: 'comparatorPureTotal',
    ComparatorFault: 'comparatorFault',
  }),
  SchedulerEnvironment: Object.freeze({
    RootChoice: 'schedulerRootInputs',
    Transfer: 'schedulerLedger',
    Preemption: 'schedulerCut schedulerCancellation',
    RootTurn: 'schedulerRootInputs schedulerClock schedulerCancellation',
    TaskStart: 'schedulerClock schedulerCancellation',
    Continuation: 'schedulerClock schedulerCancellation',
    FairService: 'schedulerWeakFairness',
    Progress:
      'schedulerWeakFairness schedulerClock schedulerCancellation schedulerFiniteArrivals schedulerDelivery schedulerSettlement',
  }),
});
const standard = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets']);
const admitted = name =>
  Object.hasOwn(contracts, name)
    ? contracts[name]
    : Object.hasOwn(environments, name)
      ? environments[name]
      : Object.hasOwn(jointGroups, name)
        ? [jointGroups[name].directory, jointProfile(name).operators]
        : null;

function dependencyHint(name) {
  return name === 'UseReducerBailout'
    ? '. For audited reducer equivalence, use UseReducerContract!Mount and !Dispatch (@0no-co/react-tla/contracts/use-reducer.tla).'
    : '';
}

const namedInstance = /\b(?:LOCAL\s+)?(\w+)\s*==\s*INSTANCE\s+(\w+)/g;

// moduleCode has removed strings and comments. A LET declaration
// (including one after other local definitions) exports no module alias.
function localInstance(definitions, match) {
  if (/^LOCAL\s/.test(match[0])) return true;
  let depth = 0;
  for (const [token] of definitions.slice(0, match.index).matchAll(/\b(?:LET|IN)\b/g)) {
    depth += token === 'LET' ? 1 : -1;
  }
  return depth > 0;
}

export function checkPublicBoundary(target = library) {
  return scanPublicBoundary(target).boundary;
}

function scanPublicBoundary(target) {
  const index = moduleIndex(tree);
  const files = Array.isArray(target)
    ? target
    : filesUnder(target).filter(file => file.endsWith('.tla'));
  const local = new Map();
  for (const file of files) {
    const name = basename(file, '.tla');
    assert.ok(!local.has(name), `Duplicate local module: ${name}`);
    assert.ok(!Object.hasOwn(contracts, name), `Local module shadows public contract: ${name}`);
    assert.ok(!Object.hasOwn(jointGroups, name), `Local module shadows joint group: ${name}`);
    if (Object.hasOwn(environments, name)) {
      const canonical = resolve(tree, environments[name][0], `${name}.tla`);
      assert.equal(resolve(file), canonical, `Local module shadows public environment: ${name}`);
    }
    local.set(name, file);
  }
  const sources = new Map();
  const localSources = new Map();
  const localImports = new Map();
  for (const file of files) {
    const name = basename(file, '.tla');
    const source = read(file);
    sources.set(basename(file), source);
    localSources.set(name, moduleCode(source));
  }
  for (const [name, definitions] of localSources) {
    const exported = new Set(moduleImports(definitions.replace(/\bLOCAL\s+INSTANCE\s+\w+/g, ' ')));
    for (const dependency of moduleImports(definitions)) {
      if (!localSources.has(dependency) || dependency === name) continue;
      if (!localImports.has(dependency)) localImports.set(dependency, new Map());
      localImports.get(dependency).set(name, exported.has(dependency));
    }
  }

  function referencingLocalModules(declaring) {
    const visible = new Set([declaring]);
    const exported = new Set([declaring]);
    for (const owner of exported) {
      for (const [importer, reexports] of localImports.get(owner) ?? []) {
        visible.add(importer);
        if (reexports) exported.add(importer);
      }
    }
    return visible;
  }

  // Track the operators visible at each use site. An importer can add
  // a qualified operator under the same alias and re-export it.
  const bindings = new Map();
  for (const [name, definitions] of localSources) {
    for (const match of definitions.matchAll(namedInstance)) {
      const [, alias, target] = match;
      if (!admitted(target)) continue;
      const scope = localInstance(definitions, match) ? [name] : referencingLocalModules(name);
      for (const mod of scope) {
        if (!bindings.has(mod)) bindings.set(mod, new Map());
        const aliases = bindings.get(mod);
        if (!aliases.has(alias)) aliases.set(alias, new Set());
        aliases.get(alias).add(target);
      }
    }
  }

  const seen = new Set();

  // The six shipped models own their private helpers. Do not admit those
  // helpers as consumer imports, even after walking the group's closure.
  const components = new Set();
  const dependencies = new Map();
  function check(name) {
    if (standard.has(name) || seen.has(name)) return;
    seen.add(name);
    const entry = admitted(name);
    assert.ok(
      local.has(name) || Boolean(entry),
      `Non-public dependency: ${name}${dependencyHint(name)}`,
    );
    if (Object.hasOwn(jointGroups, name)) {
      const closure = [];
      moduleLibraries(tree, index, resolve(tree, entry[0], name + '.tla'), closure);
      for (const path of closure) {
        dependencies.set(basename(path), read(path));
        const component = basename(path, '.tla');
        if (Object.hasOwn(contracts, component)) components.add(component);
        for (const file of files) {
          const sibling = join(dirname(file), basename(path));
          assert.ok(
            !existsSync(sibling) || realpathSync(sibling) === realpathSync(path),
            'Local module shadows joint dependency: ' + component,
          );
        }
      }
      return;
    }
    let definitions;
    if (local.has(name)) {
      const file = resolve(local.get(name));
      const directory = relative(tree, dirname(file));
      if (
        directory === '' ||
        (directory !== '..' && !directory.startsWith('..' + sep) && !isAbsolute(directory))
      ) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      } else if (
        dirname(file).startsWith(resolve(publicRoot) + sep) ||
        dirname(file) === resolve(publicRoot)
      ) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      }
      definitions = localSources.get(name);
    } else {
      const directory = entry[0];
      assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      const source = read(resolve(tree, directory, name + '.tla'));
      dependencies.set(name + '.tla', source);
      definitions = moduleCode(source);
    }
    for (const dependency of moduleImports(definitions)) {
      // The render and commit explorers use TLC's Permutations internally.
      if (['RenderPhaseContract', 'CommitPhaseContract'].includes(name) && dependency === 'TLC')
        continue;
      check(dependency);
    }
    if (!local.has(name)) return;

    const vocabulary = definitions.replace(namedInstance, (declaration, alias, targetModule) =>
      targetModule === 'ReconcilerContract' ? alias : declaration,
    );
    assert.doesNotMatch(
      vocabulary,
      /\b(?:fibers?\w*|\w*Lanes?|reconciler\w*|workInProgress\w*|effectLists?|alternates?|hostConfig)\b/i,
      `Internal vocabulary in ${name}`,
    );
    for (const [, , targetModule] of definitions.matchAll(namedInstance)) {
      assert.ok(
        admitted(targetModule),
        `Unexpected instance target: ${targetModule}${dependencyHint(targetModule)}`,
      );
    }
    for (const [alias, targets] of bindings.get(name) ?? []) {
      const names = [...targets];
      if (names.some(target => Object.hasOwn(jointGroups, target))) {
        assert.doesNotMatch(
          definitions,
          new RegExp(`\\b${alias}\\s*!\\s*\\w+\\s*!`),
          'Private joint dependency',
        );
      }
      const operators = names.flatMap(target => admitted(target)[1]);
      for (const [, operator] of definitions.matchAll(
        new RegExp(`\\b${alias}\\s*!\\s*(\\w+)`, 'g'),
      )) {
        assert.ok(
          operators.includes(operator),
          `Non-public relation: ${names.join('/')}!${operator}. Public relations: ${operators.join(', ')}`,
        );
      }
    }
    const withoutNamedInstances = definitions.replace(namedInstance, '');
    for (const imported of moduleImports(withoutNamedInstances)) {
      assert.ok(!admitted(imported), `Use a named public instance: ${imported}`);
    }
  }
  for (const name of local.keys()) check(name);
  const boundary = {
    modules: local.size,
    assumptions: [...new Set([...seen, ...components])]
      .filter(name => Object.hasOwn(contracts, name))
      .sort(),
  };
  return { boundary, files, sources, dependencies, localSources, referencingLocalModules };
}

const updateQueueTargets = new Set([
  'UpdateQueueContract',
  'UpdateQueueEnvironment',
  'UpdateQueueClassSelection',
]);

export function auditPublicBoundary(target = library, options = {}) {
  return auditConsumerBoundary(target, options).audit;
}

// Retain the exact caller text read by the audit for the in-process grader.
export function auditConsumerBoundary(target, options) {
  const { boundary, files, sources, dependencies, localSources, referencingLocalModules } =
    scanPublicBoundary(target);
  const declared = normalizeDeclaredPremises(options?.declaredPremises);
  const requiredPremises = [];
  const missingWindowModules = new Set();
  const missingCalculateModules = new Set();
  const missingCalculateTargets = new Set();
  const missingAcknowledgeModules = new Set();
  const missingAcknowledgeTargets = new Set();
  const drainOnlyModules = new Set();
  const callerChosenClassSets = new Set();
  const callerChosenReservation = new Set();

  for (const [name, definitions] of localSources) {
    for (const match of definitions.matchAll(namedInstance)) {
      const [, alias, targetModule] = match;
      const scope = localInstance(definitions, match) ? [name] : referencingLocalModules(name);
      const references = operator => {
        const pattern = new RegExp(`\\b${alias}\\s*!\\s*${operator}(?![\\w'])`);
        return [...scope].some(mod => pattern.test(localSources.get(mod)));
      };
      for (const [operator, ids] of Object.entries(operatorPremises[targetModule] ?? {})) {
        if (!references(operator)) continue;
        const scope = projectionScopes[targetModule]?.[0];
        const ref =
          scope?.slice(0, 4) ?? (targetModule === 'SchedulerEnvironment' ? '0456' : '0455');
        for (const id of ids.split(' ')) {
          if (declared.has(id)) continue;
          const existing = requiredPremises.find(row => row.id === id);
          if (existing) {
            if (!existing.modules.includes(name)) existing.modules.push(name);
            continue;
          }
          requiredPremises.push({
            id,
            operator,
            modules: [name],
            contracts: [targetModule],
            rule: 'LLP ' + ref,
            ref:
              scope ??
              ref +
                '#b' +
                {
                  Reuse: 1,
                  RefCell: 1,
                  Discard: 2,
                  Restore: 2,
                  Compare: 3,
                  ComparatorFault: 4,
                  RootChoice: 1,
                  Transfer: 1,
                  Preemption: 2,
                  RootTurn: 3,
                  TaskStart: 3,
                  Continuation: 3,
                  FairService: 4,
                  Progress: 4,
                }[operator],
            reason: `Declare and justify ${id} for ${targetModule}!${operator} (LLP ${ref}).`,
          });
        }
      }
      if (targetModule === 'StrictModeContract' && !references('Window')) {
        const residual = ['LayoutWrite', 'Resubscribe', 'TwoReaders', 'RenderWrite'].some(
          references,
        );
        const mount = ['Event', 'Allows', 'Ordered', 'Offer', 'NoWindow', 'Follows'].some(
          references,
        );
        if (!residual || mount) missingWindowModules.add(name);
      }
      if (!updateQueueTargets.has(targetModule)) continue;
      if (targetModule === 'UpdateQueueEnvironment' && !references('PublishAny')) {
        if (references('Publish')) callerChosenClassSets.add(name);
        else if (references('Drain')) drainOnlyModules.add(name);
      }
      if (
        targetModule === 'UpdateQueueClassSelection' &&
        references('Reserve') &&
        !references('ReserveAny')
      ) {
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

  if (missingWindowModules.size > 0 && !declared.has('noReplayWindowWrites')) {
    requiredPremises.push({
      id: 'noReplayWindowWrites',
      operator: 'Window',
      modules: [...missingWindowModules].sort(),
      contracts: ['StrictModeContract'],
      rule: 'LLP 0483 Rule 5',
      ref: '0024#b5',
      reason:
        'Model store writes during Strict Mode mount replay with Window or declare noReplayWindowWrites.',
    });
  }
  if (missingCalculateModules.size > 0 && !declared.has('noRenderAdjustments')) {
    requiredPremises.push({
      id: 'noRenderAdjustments',
      operator: 'Calculate',
      modules: [...missingCalculateModules].sort(),
      contracts: [...missingCalculateTargets].sort(),
      rule: 'LLP 0483 Rule 5',
      ref: '0010#b6',
      reason:
        'Consumer instantiates UpdateQueueContract or an UpdateQueue environment without calling Calculate; model Calculate or declare noRenderAdjustments.',
    });
  }
  if (missingAcknowledgeModules.size > 0 && !declared.has('noFinishedIdentityNoops')) {
    requiredPremises.push({
      id: 'noFinishedIdentityNoops',
      operator: 'AcknowledgeNoops',
      modules: [...missingAcknowledgeModules].sort(),
      contracts: [...missingAcknowledgeTargets].sort(),
      rule: 'LLP 0483 Rule 5',
      ref: '0010#b2',
      reason:
        'Consumer instantiates UpdateQueueContract or an UpdateQueue environment without calling AcknowledgeNoops; model AcknowledgeNoops or declare noFinishedIdentityNoops.',
    });
  }

  if (drainOnlyModules.size > 0 && !declared.has('drainedProjectionOnly')) {
    requiredPremises.push({
      id: 'drainedProjectionOnly',
      operator: 'Publish',
      modules: [...drainOnlyModules].sort(),
      contracts: ['UpdateQueueEnvironment'],
      rule: 'LLP 0483 Rule 3',
      ref: '0005#b6',
      reason:
        'Consumer references UpdateQueueEnvironment!Drain without Publish or PublishAny. Model publication choices or declare drainedProjectionOnly and use the drained projection.',
    });
  }
  if (callerChosenClassSets.size > 0 && !declared.has('callerChosenClassSets')) {
    requiredPremises.push({
      id: 'callerChosenClassSets',
      operator: 'PublishAny',
      modules: [...callerChosenClassSets].sort(),
      contracts: ['UpdateQueueEnvironment'],
      rule: 'LLP 0483 Rule 3',
      ref: '0010#b7',
      reason:
        'Consumer references UpdateQueueEnvironment!Publish without PublishAny. Use PublishAny or declare callerChosenClassSets to limit the claim to the chosen publication class sets.',
    });
  }
  if (callerChosenReservation.size > 0 && !declared.has('callerChosenReservation')) {
    requiredPremises.push({
      id: 'callerChosenReservation',
      operator: 'ReserveAny',
      modules: [...callerChosenReservation].sort(),
      contracts: ['UpdateQueueClassSelection'],
      rule: 'LLP 0483 Rule 3',
      ref: '0010#b9',
      reason:
        'Consumer references UpdateQueueClassSelection!Reserve without ReserveAny. Use ReserveAny or declare callerChosenReservation to limit the claim to the chosen reservations.',
    });
  }

  const notices = [];
  // @ref LLP 0458#b2. A set of contract names loses multiplicity.
  // Recognize the shipped binding verbatim, including constant substitutions.
  // A consumer can append derived observations after the shared definitions.
  const interfaces = [...localSources.values()].flatMap(source =>
    moduleImports(source).filter(name => admitted(name)),
  );
  const groups = interfaces.filter(name => Object.hasOwn(jointGroups, name));
  let joint;
  if (files.length === 1 && interfaces.length === 1 && groups.length === 1) {
    const binding = jointBinding(basename(files[0], '.tla'), sources.get(basename(files[0])));
    if (binding?.group === groups[0] && binding.premises.every(id => declared.has(id))) {
      const { group, bound, premises } = binding;
      const expected = jointProfile(group, jointProfile(group).bound !== bound);
      const configs = profileConfigs(files[0], options?.configs);
      if (configs.length && configs.every(cfg => compatibleConfig(expected.config, cfg, true))) {
        joint = { group, bound, premises };
      }
    }
  }
  if ((interfaces.length > 1 || boundary.assumptions.length > 1 || groups.length) && !joint) {
    const blocker = compositionBlocker(
      files,
      interfaces,
      declared,
      options?.configs,
      requiredPremises,
    );
    if (blocker)
      notices.push({
        id: 'multiContractComposition',
        contracts: boundary.assumptions,
        declared: declared.has('multiContractComposition'),
        ...(groups.length
          ? {
              groups,
              missing: [...new Set(groups.flatMap(name => jointGroups[name].premises))].filter(
                id => !declared.has(id),
              ),
            }
          : {}),
        reason: groups.length
          ? 'Check the jointProfile binding, directives and listed premises. ' + blocker
          : `State and justify how the observations from ${interfaces.join(', ')} are coupled. ${blocker}`,
      });
  }

  const audit = {
    ...(joint ? { joint } : {}),
    modules: boundary.modules,
    assumptions: boundary.assumptions,
    requiredPremises,
    declaredPremises: [...declared].sort(),
    notices,
  };
  return { audit, sources, dependencies };
}
