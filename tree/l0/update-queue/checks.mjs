import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { check } from '../../../scripts/model-check.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';

const assets = new URL('./', import.meta.url);
const SYNC_LANE = 2;
const TRANSITION_LANES = 0x3fff00;
const types = new URL('../../../harness/generated/TraceTypes.tla', import.meta.url);

function observedClasses(trace) {
  const labels = new Map([[SYNC_LANE, 'sync']]);
  const laneClass = (lane) => {
    if (lane === 0) return 'none';
    if (!labels.has(lane)) {
      if ((lane & ~TRANSITION_LANES) !== 0 || (lane & (lane - 1)) !== 0) {
        throw new Error(`Unexpected queue update lane: ${lane}`);
      }
      labels.set(lane, `deferred-${labels.size}`);
    }
    return labels.get(lane);
  };
  const includedClasses = (mask) => {
    if (!Number.isInteger(mask) || mask === 0 || (mask & ~(SYNC_LANE | TRANSITION_LANES)) !== 0) {
      throw new Error(`Unexpected queue render lanes: ${mask}`);
    }
    const classes = [];
    while (mask) {
      const lane = mask & -mask;
      classes.push(laneClass(lane));
      mask ^= lane;
    }
    return classes.sort();
  };
  const requests = new Map();
  for (const { event, queued } of trace) {
    if (event !== 'react:queue-render') continue;
    for (const [id, lane] of JSON.parse(queued)) {
      if (lane !== 0 && !requests.has(id)) requests.set(id, laneClass(lane));
    }
  }
  return { laneClass, includedClasses, requests };
}

function project(trace, greyBox, development) {
  const steps = [];
  const { laneClass, includedClasses, requests } = observedClasses(trace);
  const observations = { renders: 0, commits: 0, roots: 0, profilerCommits: 0 };
  let mounted = false;
  let renderLanes, commitLanes, rootState, publication, hookClasses, hookRootLanes;
  let renderedHook = false;
  let deferredSubmitted = false;
  let observedCalculations = 0;
  const callLabels = [];
  const seenCall = (id) => {
    if (!Number.isInteger(id) || id < 1 || id > callLabels.length) throw new Error(`Unknown queue call: ${id}`);
    return id;
  };
  const register = ({ id, label }) => {
    if (id !== callLabels.length + 1) throw new Error(`Out-of-order queue call: ${id}`);
    if (!Number.isInteger(label) || label < 0 || label > 9) throw new Error(`Invalid fixture label: ${label}`);
    callLabels.push(label);
    return id;
  };
  const valueOf = (value) => Array.from(value, Number);
  for (const { event, ...data } of trace) {
    if (!greyBox && event.startsWith('react:')) throw new Error('Unexpected release instrumentation');
    if (event === 'react:root') {
      observations.roots++;
      rootState = data;
    }
    if (event === 'react:commit') {
      observations.commits++;
      commitLanes = data.lanes;
    }
    if (event === 'react:profile' && data.marker === 'commit-started') observations.profilerCommits++;
    if (event === 'react:render-start') renderLanes = data.lanes;

    if (!mounted) {
      mounted = event === 'host:queue-drain' && data.value === '';
      continue;
    }
    switch (event) {
      case 'host:queue-request':
        steps.push({ op: 'request', id: register(data), classes: requests.has(data.id) ? [requests.get(data.id)] :
          data.priority === 'sync' ? ['sync'] :
            greyBox || deferredSubmitted ? ['deferred-1', 'deferred-2'] : ['deferred-1'], kind: data.kind });
        if (data.priority !== 'sync') deferredSubmitted = true;
        break;
      case 'react:queue-render': {
        observations.renders++;
        renderedHook = true;
        hookClasses = includedClasses(data.classes);
        hookRootLanes = renderLanes;
        const queued = JSON.parse(data.queued).map(([id, lane, eager, state]) =>
          [seenCall(id), laneClass(lane), eager, eager ? valueOf(state) : []]);
        if (queued.length) observedCalculations++;
        steps.push({ op: 'render', classes: hookClasses, value: valueOf(data.base), queued });
        break;
      }
      case 'host:queue-adjustment':
        observedCalculations++;
        steps.push({ op: 'adjustment', id: register(data) });
        break;
      case 'host:queue-run':
        steps.push({ op: 'run' });
        break;
      case 'host:queue-yield':
        steps.push({ op: 'yield' });
        break;
      case 'host:queue-publication':
        if (greyBox) {
          if (commitLanes === undefined || publication !== undefined) throw new Error('Unexpected host publication');
          publication = valueOf(data.value);
        } else {
          steps.push({ op: 'publication', value: valueOf(data.value) });
        }
        break;
      case 'react:root':
        if (renderedHook && hookRootLanes !== commitLanes) throw new Error('Hook attempt does not match the committing root classes');
        steps.push({ op: 'root-commit', classes: renderedHook ? hookClasses : includedClasses(commitLanes), renderedHook,
          published: publication !== undefined, value: publication ?? [] });
        commitLanes = undefined;
        publication = undefined;
        renderedHook = false;
        break;
      case 'host:queue-drain':
        steps.push({ op: 'drain', value: valueOf(data.value) });
        break;
    }
  }
  if (!mounted || steps.at(-1)?.op !== 'drain') throw new Error('Missing required queue drains');
  if (greyBox && (observations.roots < 1 || observations.roots !== observations.commits ||
      rootState.pendingLanes !== 0 || rootState.suspendedLanes !== 0 || rootState.pingedLanes !== 0 ||
      (development && observations.profilerCommits !== observations.commits))) {
    throw new Error('Missing queue, DevTools or profiler observations');
  }
  return { steps, observations, callLabels, observedCalculations };
}

function tla(value) {
  if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  return `[${Object.entries(value).map(([name, entry]) => `${name} |-> ${tla(entry)}`).join(', ')}]`;
}

function matches(trace, steps, greyBox, callLabels) {
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-observation-'));
  try {
    for (const file of ['UpdateQueue.tla', 'UpdateQueueContract.tla', 'UpdateQueueRefinement.tla', 'TraceUpdateQueue.tla']) {
      cpSync(new URL(file, assets), join(scratch, file));
    }
    cpSync(types, join(scratch, 'TraceTypes.tla'));
    cpSync(new URL('TraceUpdateQueue.trace.cfg', assets), join(scratch, 'Trace.cfg'));

    function accepts(goal) {
      writeFileSync(join(scratch, 'QueueObservation.tla'), [
        '---- MODULE QueueObservation ----',
        `Steps == ${tla(steps)}`,
        `RawEvents == ${tla(trace)}`,
        `GreyBox == ${tla(greyBox)}`,
        `Goal == ${goal}`,
        `CallLabels == ${tla(callLabels)}`,
        '====',
        '',
      ].join('\n'));
      const { status, output } = checkModule('TraceUpdateQueue.tla', 'Trace.cfg', scratch);
      if (status !== 0 && /Invariant NeverAccepted is violated/.test(output)) return true;
      if (status === 0 && output.includes('No error has been found')) return false;
      throw new Error(`Trace checker failed: ${output}`);
    }

    if (accepts(steps.length)) return { accepted: true };
    let first = 1;
    let last = steps.length;
    while (first < last) {
      const middle = Math.floor((first + last) / 2);
      if (accepts(middle)) first = middle + 1;
      else last = middle;
    }
    return { accepted: false, counterexample: steps.slice(0, first) };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function checkQueue(trace, variant) {
  const greyBox = variant.source === 'main';
  const { steps, observations, callLabels } = project(trace, greyBox, variant.mode === 'development');
  const publications = trace.filter(({ event }) => event === 'host:queue-publication').map(({ value }) => value);
  return { ...matches(trace, steps, greyBox, callLabels), publications, ...(greyBox ? { observations } : {}) };
}

function normalize(steps, callLabels, greyBox) {
  const names = new Map();
  const labels = callLabels.map((label) => {
    if (!names.has(label)) names.set(label, names.size + 1);
    return names.get(label);
  });
  const relabel = (value) => value.map((label) => names.get(label) ?? 0);
  const normalized = [];
  for (const step of steps) {
    if (!greyBox && step.op === 'run' && normalized.at(-1)?.op === 'yield') {
      normalized.pop();
      continue;
    }
    normalized.push({
      ...step,
      ...(step.value ? { value: relabel(step.value) } : {}),
      ...(step.queued ? { queued: step.queued.map(([id, cls, eager, value]) =>
        [id, cls, eager, relabel(value)]) } : {}),
    });
  }
  return { steps: normalized, callLabels: labels };
}

function checkSchema(trace, fields) {
  for (const event of trace) {
    const schema = fields[event.event];
    if (!schema || Object.keys(event).length !== Object.keys(schema).length + 1) {
      throw new Error(`Unexpected trace record: ${event.event}`);
    }
    for (const [field, type] of Object.entries(schema)) {
      const value = event[field];
      if (typeof value !== type || (type === 'number' && !Number.isSafeInteger(value)) ||
          (field === 'seq' && value < 0)) {
        throw new Error(`Invalid trace field: ${event.event}.${field}`);
      }
    }
  }
}

export function makeTraceChecker({
  model = readFileSync(new URL('UpdateQueue.tla', assets), 'utf8'),
  source = readFileSync(new URL('TraceUpdateQueue.tla', assets), 'utf8'),
  contract = readFileSync(new URL('UpdateQueueContract.tla', assets), 'utf8'),
  seed = 0,
} = {}) {
  const refinement = readFileSync(new URL('UpdateQueueRefinement.tla', assets), 'utf8');
  const config = readFileSync(new URL('TraceUpdateQueue.trace.cfg', assets), 'utf8');
  const schema = readFileSync(types, 'utf8');
  const fields = JSON.parse(readFileSync(new URL('TraceTypes.json', types), 'utf8'));
  const cache = new Map();
  return async (trace, variant) => {
    const greyBox = variant.source === 'main';
    const publications = trace.filter(({ event }) => event === 'host:queue-publication').map(({ value }) => value);
    try {
      checkSchema(trace, fields);
      const projected = project(trace, greyBox, variant.mode === 'development');
      const { steps, callLabels } = normalize(projected.steps, projected.callLabels, greyBox);
      const signature = JSON.stringify([greyBox, steps, callLabels]);
      if (cache.has(signature)) return { accepted: cache.get(signature), publications, observedCalculations: projected.observedCalculations };
      const observation = [
        '---- MODULE QueueObservation ----',
        `Steps == ${tla(steps)}`,
        `RawEvents == ${tla(trace)}`,
        `GreyBox == ${tla(greyBox)}`,
        `Goal == ${steps.length}`,
        `CallLabels == ${tla(callLabels)}`,
        '====',
      ].join('\n');
      const result = await check({
        source, config, seed: BigInt(seed), workers: 1,
        loadModule: (name) => ({ UpdateQueue: model, UpdateQueueContract: contract, UpdateQueueRefinement: refinement,
          TraceTypes: schema, QueueObservation: observation })[name],
      });
      const accepted = result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted';
      if (!accepted && result.status !== 'success') {
        throw new Error(`Trace checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
      }
      cache.set(signature, accepted);
      return { accepted, publications, observedCalculations: projected.observedCalculations };
    } catch (error) {
      return { accepted: false, publications, finding: error.message };
    }
  };
}
