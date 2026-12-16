import assert from 'node:assert/strict';
import { normalizeDeclaredPremises } from './declared-premises.mjs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesUnder, moduleImports, moduleIndex, read } from '../scripts/specs.mjs';

export const publicRoot = fileURLToPath(new URL('.', import.meta.url));
export const library = fileURLToPath(new URL('../tree/l5/library-contracts/', import.meta.url));
export const tree = fileURLToPath(new URL('../tree/', import.meta.url));
export const contracts = Object.freeze({
  ExternalStoreContract: Object.freeze(['../public/contracts', Object.freeze(['Request', 'Reads'])]),
  SuspenseContract: Object.freeze(['../public/contracts', Object.freeze(['Content', 'ShowContent'])]),
  TransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Pending'])]),
  SuspenseTransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Allows', 'Frame'])]),
  UpdateQueueContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Submit', 'Publish', 'Calculate', 'AcknowledgeNoops', 'Behavior'])]),
  StrictModeContract: Object.freeze(['../public/contracts', Object.freeze(['Event', 'Allows', 'Ordered', 'Offer'])]),
  RenderCommitContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Event', 'Begin', 'Mutation', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
  ReconcilerContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Request', 'Publication', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
});
export const environments = Object.freeze({
  UpdateQueueEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'Sync', 'ValidClasses', 'Classes', 'Init', 'SubmitUrgent', 'SubmitDeferred',
    'Calculate', 'Publish', 'AcknowledgeNoops', 'Drain', 'Quiescent', 'Behavior',
  ])]),
  UpdateQueueClassSelection: Object.freeze(['../public/environments', Object.freeze([
    'Sync', 'ValidClasses', 'Classes', 'OutstandingClasses', 'AdmissibleSelection',
    'Init', 'SubmitUrgent', 'SubmitDeferred', 'Calculate', 'AcknowledgeNoops',
    'Reserve', 'Abort', 'Publish', 'Quiescent', 'Behavior',
  ])]),
  SuspenseEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'Empty', 'FallbackOf', 'Init', 'Suspend', 'Settle',
    'Invalidate', 'ShowFallback', 'Reveal', 'Step', 'Settled',
  ])]),
  SuspenseTransitionsEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'Empty', 'Init', 'StartUrgent', 'StartTransition', 'Settle',
    'PublishPreview', 'PublishFallback', 'PublishResult', 'Quiescent',
  ])]),
  RootEnvironment: Object.freeze(['../public/environments', Object.freeze([
    'ValidBounds', 'LastAppliedId', 'TokenFor', 'FrameFor', 'Init', 'Submit',
    'Publish', 'RunLayout', 'RunPassive', 'RunPaint', 'Quiescent', 'Behavior',
  ])]),
});
const standard = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets']);
const admitted = name => (Object.hasOwn(contracts, name)
  ? contracts[name]
  : Object.hasOwn(environments, name) ? environments[name] : null);

const namedInstance = /\b(\w+)\s*==\s*INSTANCE\s+(\w+)/g;

function moduleCode(source) {
  const lines = source.split(/\r?\n/);
  const code = [];
  const token = /\\\*.*|"(?:\\.|[^"\\])*"|\(\*/g;
  const block = /\(\*|\*\)/g;
  let depth = 0;
  for (const line of lines) {
    let clean = '';
    let offset = 0;
    // Inside nested block comments only the comment delimiters matter.
    while (offset < line.length) {
      const pattern = depth ? block : token;
      pattern.lastIndex = offset;
      const match = pattern.exec(line);
      if (!depth) clean += line.slice(offset, match?.index) + ' ';
      if (!match) break;
      if (match[0] === '(*') depth++;
      if (match[0] === '*)') depth--;
      offset = pattern.lastIndex;
    }
    code.push(clean);
  }
  const definitions = code.join('\n');
  const start = definitions.search(/^[ \t]*-{4,}\s*MODULE\b/m);
  return definitions.slice(Math.max(0, start)).split(/^[ \t]*={4,}[ \t]*$/m, 1)[0];
}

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
    assert.ok(local.has(name) || Boolean(entry), `Non-public dependency: ${name}`);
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
    for (const dependency of moduleImports(definitions)) check(dependency);
    if (!local.has(name)) return;

    const vocabulary = definitions.replace(namedInstance, (declaration, alias, targetModule) =>
      targetModule === 'ReconcilerContract' ? alias : declaration);
    assert.doesNotMatch(vocabulary, /\b(?:fibers?\w*|\w*Lanes?|reconciler\w*|workInProgress\w*|effectLists?|alternates?|hostConfig)\b/i,
      `Internal vocabulary in ${name}`);
    for (const [, alias, targetModule] of definitions.matchAll(namedInstance)) {
      const allowed = admitted(targetModule);
      assert.ok(allowed, `Unexpected instance target: ${targetModule}`);
      for (const [, operator] of definitions.matchAll(new RegExp(`\\b${alias}\\s*!\\s*(\\w+'?)`, 'g'))) {
        assert.ok(allowed[1].includes(operator), `Non-public relation: ${targetModule}!${operator}`);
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

  const missingCalculateModules = new Set();
  const missingCalculateTargets = new Set();
  const missingAcknowledgeModules = new Set();
  const missingAcknowledgeTargets = new Set();
  const drainOnlyModules = new Set();

  for (const [name, definitions] of localSources) {
    const scope = referencingLocalModules(name);
    for (const [, alias, targetModule] of definitions.matchAll(namedInstance)) {
      if (!updateQueueTargets.has(targetModule)) continue;
      const references = operator => {
        const pattern = new RegExp(`\\b${alias}\\s*!\\s*${operator}(?![\\w'])`);
        return [...scope].some(mod => pattern.test(localSources.get(mod)));
      };
      if (targetModule === 'UpdateQueueEnvironment' && references('Drain') && !references('Publish')) {
        drainOnlyModules.add(name);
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
      reason: 'Consumer references UpdateQueueEnvironment!Drain without Publish. Model publication choices or declare drainedProjectionOnly and use the drained projection.',
    });
  }

  const notices = [];
  if (boundary.assumptions.length > 1) {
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
