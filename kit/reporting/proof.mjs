import { basename } from 'node:path';
import { allLeaves, checkoutInputs, commitFixtures, renderFixtures } from '../replay/leaves.mjs';
import { fixtures as queue } from '../../tree/l0/update-queue/drive.mjs';
import { fixtures as schedule, claimedOrdinaryFixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { fixtures as context } from '../../tree/l0/context/drive.mjs';
import { fixtures as effects } from '../../tree/l0/effects/drive.mjs';
import { fixtures as refs } from '../../tree/l0/refs/drive.mjs';
import { fixtures as suspense } from '../../tree/l0/suspense/drive.mjs';
import { fixtures as transitions } from '../../tree/l0/transitions/drive.mjs';
import { fixtures as activity } from '../../tree/l0/activity/drive.mjs';
import { fixtures as children } from '../../tree/l0/child-reconcile/drive.mjs';
import { fixtures as strict } from '../../tree/l0/strict-mode/drive.mjs';
import { fixtures as errors } from '../../tree/l0/error-boundaries/drive.mjs';
import { fixtures as store } from '../../tree/l0/external-store/drive.mjs';
import { fixtures as concurrent } from '../../tree/l1/concurrent-updates/drive.mjs';
import { fixtures as effectsRefs } from '../../tree/l1/effects-refs/drive.mjs';
import { fixtures as cycle } from '../../tree/l1/render-commit/drive.mjs';
import { fixtures as stores } from '../../tree/l1/external-stores/conformance.mjs';
import { cases as propagation } from '../../tree/l1/context-propagation/conformance.mjs';
import { cases as workLoop } from '../../tree/l1/lanes-scheduler-work-loop/conformance.mjs';
import { fixtures as suspenseTransitions } from '../../tree/l1/suspense-transitions/conformance.mjs';
import { cases as reconciler } from '../../tree/l2/reconciler/conformance.mjs';
import { fixtures as lanes } from '../../tree/l0/lanes/drive.mjs';
import { fixtures as scheduler } from '../../tree/l0/scheduler/drive.mjs';
import { fixtures as classes } from '../../tree/l2/class-reconciler/conformance.mjs';
import { noopFixtures } from '../../tree/l3/noop/conformance.mjs';
import { fixtures as test } from '../../tree/l3/test/conformance.mjs';
import { fixtures as events } from '../../tree/l3/dom/events/conformance.mjs';
import { fixtures as host } from '../../tree/l3/dom/conformance.mjs';
import { fixtures as hydration } from '../../tree/l3/dom/hydration-conformance.mjs';
import { fixtures as singletons } from '../../tree/l3/dom/singletons-conformance.mjs';
import { fixtures as resources } from '../../tree/l3/dom/resources-conformance.mjs';
import { fixtures as fizz } from '../../tree/l4/fizz/fixtures.mjs';
import { fixtures as pairing } from '../../tree/l4/fizz-hydration/fixtures.mjs';
import { coreApiFixtures } from '../replay/core-api.mjs';
import { pinnedFlightFindings, isCollectionAliasId, latePipeOwedItemId, nativeConstructorAliasId, rejectingRepeatableId } from './flight-wire-findings.mjs';

export const adjustmentCheck = 'update-queue/retain-render-adjustments';

// Use the grader's inputs. Saved reports aren't part of the consumer package.
const fixtures = {
  'update-queue': [...queue, { id: adjustmentCheck.split('/')[1] }],
  'root-schedule': [...schedule, ...claimedOrdinaryFixtures],
  context, effects, refs, suspense, transitions, activity,
  'render-phase': renderFixtures,
  'commit-phase': commitFixtures,
  'child-reconcile': children,
  'strict-mode': strict,
  'error-boundaries': errors,
  'external-store': store,
  'concurrent-updates': concurrent,
  'effects-refs': effectsRefs,
  'render-commit': cycle,
  'external-stores': stores,
  'context-propagation': propagation,
  'lanes-scheduler-work-loop': workLoop,
  'suspense-transitions': Object.keys(suspenseTransitions).map(id => ({ id })),
  reconciler: Object.keys(reconciler).map(id => ({ id })),
};

export function fixtureSteps(area, id) {
  return fixtures[area]?.find(fixture => fixture.id === id)?.steps;
}

const fixtureIds = new Map(Object.entries(fixtures).map(([area, list]) =>
  [area, new Set(list.map(({ id }) => id))]));
// The empty-root check has no fixture segment. "empty" is only a bare hint.
fixtureIds.set('empty-root', new Set([undefined]));
for (const area of ['update-queue', 'root-schedule', 'render-phase', 'commit-phase', 'effects', 'refs']) {
  fixtureIds.get(area).add('generated');
}

export function* completeCheckIds(variant, pin) {
  const { source, mode, hostMode } = variant;
  const key = [source, mode, hostMode].join('/');
  const groups = new Map(fixtureIds);
  groups.set('scheduler', [...scheduler.map(f => f.id), 'generated']);
  if (source === 'main') groups.set('lanes', [...lanes.map(f => f.id), 'generated']);
  groups.set('class-components', classes);
  groups.set('noop', noopFixtures(hostMode));
  groups.set('core-api', coreApiFixtures(hostMode));
  if (hostMode === 'mutation') {
    groups.set('test-renderer', test);
    groups.set('dom-events', events);
    groups.set('dom-host', host);
    groups.set('hydration', hydration);
    groups.set('dom-singletons', singletons);
    groups.set('dom-resources', Object.keys(resources));
    groups.set('fizz', Object.keys(fizz));
    groups.set('fizz-hydration', Object.keys(pairing));
  }
  for (const [area, ids] of groups) {
    for (const id of ids) yield id === undefined ? `${area}/${key}` : `${area}/${id}/${key}`;
  }
  for (const { id } of pinnedFlightFindings(variant, pin)) yield id;
}

// Most areas share an LLP filename stem. Resolve grouped leaves and exceptions here.
function stem(area, fixture) {
  switch (area) {
    case 'empty-root': return 'conformance-results';
    case 'noop': return 'noop-host';
    case 'test-renderer': return 'test-renderer-host';
    case 'render-commit': return 'render-commit-cycle';
    case 'fizz': return 'fizz-streaming';
    case 'dom-host': return 'dom-mutation-host';
    case 'dom-events': return 'dom-event-' + fixture;
    case 'class-components':
      return fixture === 'lifecycle' ? 'class-lifecycle' : fixture === 'pure-comparison' ? 'pure-component' : 'class-update-queue';
    case 'core-api':
      // These recorded fixtures own a specific profile even when a second
      // LLP later shares the same filename prefix.
      if (fixture === 'act') return 'act-queue';
      if (fixture === 'effect-event') return 'effect-event-publication';
      if (fixture === 'use-id') return 'use-id-hydration';
      if (fixture === 'profiler') return 'profiler-commit';
      if (fixture === 'view-transition') return 'view-transition-commit';
      if (fixture === 'fragment') return 'fragment-normalization';
      if (fixture === 'children') return 'children-traversal';
      if (fixture === 'use-state-bailout') return 'usestate-bailout';
      if (fixture === 'use-reducer-bailout') return 'usereducer-bailout';
      if (fixture === 'deferred-objectis') return 'usedeferredvalue-objectis';
      if (fixture === 'optimistic-passthrough') return 'useoptimistic-passthrough';
      return fixture === 'fragment-listeners' ? 'dom-fragment-listeners' : fixture;
    default: return area;
  }
}

function ruleFor(id, area, fixture, owners) {
  if (id === rejectingRepeatableId) return '0130#b8';
  if (id === latePipeOwedItemId) return '0138#b6';
  if (id === nativeConstructorAliasId) return '0245#b1';
  if (isCollectionAliasId(id)) return '0096#b1';
  const name = stem(area, fixture);
  let owner = owners.get(name);
  if (!owner && area === 'core-api') {
    const candidates = [...owners].filter(([slug]) => slug.startsWith(name + '-'));
    if (candidates.length === 1) owner = candidates[0][1];
  }
  if (!owner) return;
  const [llp, rules] = owner;
  if (id.startsWith(adjustmentCheck + '/')) return llp + '#b2';
  if (area === 'strict-mode' && strict.some(f => f.id === fixture && f.reader)) return llp + '#b5';
  if (area === 'suspense-transitions' && fixture === 'urgent-over-preview') return llp + '#b7';
  if (area === 'update-queue' && fixture === 'generated') return llp + '#b5';
  // Prefer a paired trace rule. Otherwise point to the start of the area's behaviour.
  const replay = [...rules].find(([, rule]) => rule.targets.some(target => target.includes('/Trace')));
  return llp + '#' + (replay?.[0] ?? rules.keys().next().value);
}

const areas = new Set(['empty-root', 'update-queue', ...allLeaves, 'dom-events', 'flight-wire']);
const checkId = /^([\w-]+)(?:\/([^/]+))?\/(main|release)\/(development|production)\/(mutation|persistence)$/;

export function checkProofIndex(docs, { validateFixtures = false } = {}) {
  const owners = new Map();
  for (const [llp, doc] of docs) {
    if (!doc.rules.size) continue;
    const name = basename(doc.file, '.explainer.md').slice(5);
    owners.set(name, [llp, doc.rules]);
  }
  return id => {
    const match = checkId.exec(id);
    if (!match) return;
    const [, area, fixture, source, mode, host] = match;
    if (!areas.has(area)) return;
    // Reports can still point to the owning rule for a new or custom fixture.
    if (validateFixtures && fixtureIds.has(area) && !fixtureIds.get(area).has(fixture)) return;
    const key = ruleFor(id, area, fixture, owners);
    if (!key) return;
    const leaf = area === 'dom-events' ? 'dom-host' : area;
    const select = leaf === 'flight-wire' ? '' : ' --leaf ' + leaf;
    const strict = area === 'update-queue' && fixture === 'generated' ? ' --strict' : '';
    const checkoutOnly = source === 'main' || !select || !!strict || !!checkoutInputs[leaf];
    const command = `react-tla conformance --source ${source} --mode ${mode} --host ${host}${select}${strict}`;
    return { area, llp: key.split('#')[0], key, command, checkoutOnly };
  };
}

export function proofRun({ command, checkoutOnly }) {
  return 'Run  ' + (checkoutOnly ? 'Source checkout only · ' : '') + command;
}

export function proofPointer({ llp, key }) {
  return `LLP ${llp} · react-tla explain '${key}'`;
}

export function conformanceHints(key, checkProof) {
  const direct = checkProof(key);
  const proofs = direct ? [direct] : Object.entries(fixtures)
    .filter(([, list]) => list.some(({ id }) => id === key))
    .map(([area]) => checkProof(`${area}/${key}/release/production/mutation`));
  if (key === 'empty') proofs.unshift(checkProof('empty-root/release/production/mutation'));
  return proofs.flatMap(proof => [
    `Conformance  ${proof.area} · ${proofPointer(proof)}`,
    proofRun(proof),
  ]);
}
