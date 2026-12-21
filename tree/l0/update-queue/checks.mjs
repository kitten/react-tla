import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { join } from 'node:path';
import { checkModule } from '../../../src/checker/checker.mjs';
import { checkTraceCursor } from '../../../kit/replay-validation.mjs';
import { loadTraceTypes } from '../../../harness/trace/trace-types.mjs';
import {
  completedModelCheck, hostTraceAccepted, reachedTraceAcceptance, tlaTraceValue as tla, withScratch,
} from '../../../kit/host-replay.mjs';

const assets = new URL('./', import.meta.url);
const SYNC_LANE = 2;
const DEFAULT_LANE = 32;
const TRANSITION_LANES = 0x3fff00;

function checkRenderMask(mask) {
  if (!Number.isSafeInteger(mask) || mask <= 0 || mask > (SYNC_LANE | TRANSITION_LANES) ||
      (mask & ~(SYNC_LANE | TRANSITION_LANES)) !== 0) {
    throw new Error(`Unexpected queue render lanes: ${mask}`);
  }
}

function observedClasses(trace) {
  const labels = new Map([[SYNC_LANE, 'sync']]);
  const laneClass = (lane) => {
    if (lane === 0) return 'none';
    if (!labels.has(lane)) {
      if (!Number.isSafeInteger(lane) || lane <= 0 || lane > TRANSITION_LANES ||
          (lane & ~TRANSITION_LANES) !== 0 || (lane & (lane - 1)) !== 0) {
        throw new Error(`Unexpected queue update lane: ${lane}`);
      }
      labels.set(lane, `deferred-${labels.size}`);
    }
    return labels.get(lane);
  };
  const includedClasses = (mask) => {
    checkRenderMask(mask);
    const classes = [];
    while (mask) {
      const lane = mask & -mask;
      classes.push(laneClass(lane));
      mask ^= lane;
    }
    return classes.sort();
  };
  const requests = new Map();
  const queues = new Map();
  for (const row of trace) {
    if (row.event !== 'react:queue-render') continue;
    const entries = JSON.parse(row.queued);
    if (!Array.isArray(entries)) throw new Error('Invalid queue entries');
    queues.set(row, entries);
    for (const entry of entries) {
      if (!Array.isArray(entry) || entry.length !== 4) throw new Error('Invalid queue entry');
      const [id, lane, eager, state] = entry;
      if (typeof eager !== 'boolean' || (eager ? typeof state !== 'string' : state !== null)) {
        throw new Error('Invalid queue eager state');
      }
      if (lane === 0) continue;
      const cls = laneClass(lane);
      if (requests.has(id) && requests.get(id) !== cls) throw new Error('Queue request changed lanes');
      requests.set(id, cls);
    }
  }
  return { laneClass, includedClasses, requests, queues };
}

function project(trace, greyBox, development, fields = loadTraceTypes().json) {
  const steps = [];
  const { laneClass, includedClasses, requests, queues } = observedClasses(trace);
  const observations = { renders: 0, commits: 0, roots: 0, profilerCommits: 0 };
  let mounted = false, initialPublication = false, initialRun = false;
  let renderLanes, commitLanes, rootState, publication, hookClasses, hookRootLanes;
  let renderedHook = false;
  let running = false, readInSlice = false;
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
  const valueOf = (value) => {
    if (typeof value !== 'string' || /[^0-9]/.test(value)) throw new Error('Invalid queue value');
    return Array.from(value, Number);
  };
  for (const [index, { event, ...data }] of trace.entries()) {
    if (!greyBox && event.startsWith('react:')) throw new Error('Unexpected release instrumentation');
    if (commitLanes !== undefined && (event === 'react:commit' || event === 'react:render-start' ||
        event === 'host:queue-drain' || event === 'host:queue-yield')) {
      throw new Error('Missing root observation before the next queue boundary');
    }
    if (event === 'react:root') {
      if (commitLanes === undefined) throw new Error('Unexpected queue root observation');
      if (!mounted && !initialPublication) throw new Error('Invalid initial queue observation');
      if (mounted) {
        if (data.pendingLanes !== 0) checkRenderMask(data.pendingLanes);
        if (data.suspendedLanes !== 0 || data.pingedLanes !== 0) throw new Error('Unexpected queue root suspension');
      }
      observations.roots++;
      rootState = data;
      renderLanes = undefined;
      if (!mounted) commitLanes = undefined;
    }
    if (event === 'react:commit') {
      if (data.lanes !== renderLanes) throw new Error('Queue commit does not match the render');
      const marker = trace[index - 1];
      if (development && (marker?.event !== 'react:profile' ||
          marker.marker !== 'commit-started' || marker.lanes !== data.lanes)) {
        throw new Error('Missing matching queue profiler marker before commit');
      }
      observations.commits++;
      commitLanes = data.lanes;
    }
    if (event === 'react:profile') {
      if (!development) throw new Error('Unexpected queue profiler marker in production');
      if (data.marker === 'commit-started') observations.profilerCommits++;
    }
    if (event === 'react:render-start') {
      if (!mounted && (!initialRun || renderLanes !== undefined || initialPublication || data.lanes !== DEFAULT_LANE)) {
        throw new Error('Invalid queue mount render');
      }
      if (mounted) {
        checkRenderMask(data.lanes);
        if (!running || renderLanes !== undefined) throw new Error('Unexpected queue render start');
      }
      readInSlice = false;
      renderLanes = data.lanes;
    }

    if (!mounted) {
      if (event === 'react:queue-render') throw new Error('Unexpected queue update during mount');
      if (event === 'react:root' &&
          (data.pendingLanes !== 0 || data.suspendedLanes !== 0 || data.pingedLanes !== 0)) {
        throw new Error('Unfinished queue mount');
      }
      if (event === 'host:queue-publication' && initialRun && !initialPublication && data.value === '') {
        if (greyBox && commitLanes === undefined) throw new Error('Missing mount commit before publication');
        initialPublication = true;
      } else if (event === 'host:queue-drain' && initialPublication && data.value === '') {
        mounted = true;
      } else if (event === 'host:queue-run' && !initialRun && !initialPublication) {
        initialRun = true;
      } else if (event.startsWith('host:queue-')) {
        throw new Error('Invalid initial queue observation');
      }
      continue;
    }
    switch (event) {
      case 'host:queue-request':
        if (!['append', 'identity', 'value'].includes(data.kind)) throw new Error('Invalid queue request kind');
        if (!['sync', 'transition'].includes(data.priority) ||
            (requests.has(data.id) && (requests.get(data.id) === 'sync') !== (data.priority === 'sync'))) {
          throw new Error('Queue request priority disagrees with its observed lane');
        }
        steps.push({ op: 'request', id: register(data), classes: requests.has(data.id) ? [requests.get(data.id)] :
          data.priority === 'sync' ? ['sync'] :
            greyBox || deferredSubmitted ? ['deferred-1', 'deferred-2'] : ['deferred-1'], kind: data.kind });
        if (data.priority !== 'sync') deferredSubmitted = true;
        break;
      case 'react:queue-render': {
        if (readInSlice || commitLanes !== undefined) throw new Error('Unexpected queue hook read');
        readInSlice = true;
        observations.renders++;
        renderedHook = true;
        hookClasses = includedClasses(data.classes);
        checkRenderMask(renderLanes);
        if ((data.classes & renderLanes) !== renderLanes) throw new Error('Hook omitted a root render lane');
        hookRootLanes = renderLanes;
        const queued = queues.get(trace[index]).map(([id, lane, eager, state]) =>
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
        running = true;
        steps.push({ op: 'run' });
        break;
      case 'host:queue-yield':
        // Resuming work reenters the root, possibly without rereading the hook.
        running = false;
        renderLanes = undefined;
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
        if (renderLanes !== undefined) throw new Error('Unfinished queue render at drain');
        if (greyBox && rootState.pendingLanes !== 0) throw new Error('Unfinished queue root at drain');
        running = false;
        steps.push({ op: 'drain', value: valueOf(data.value) });
        break;
    }
  }
  if (!mounted || steps.at(-1)?.op !== 'drain') throw new Error('Missing required queue drains');
  if (greyBox && (observations.roots < 1 || observations.roots !== observations.commits ||
      (development && observations.profilerCommits !== observations.commits))) {
    throw new Error('Missing queue, DevTools or profiler observations');
  }
  checkSchema(trace, fields);
  return { steps, observations, callLabels, observedCalculations };
}

function queueObservation(trace, steps, greyBox, callLabels, goal) {
  return [
    '---- MODULE QueueObservation ----',
    `Steps == ${tla(steps)}`,
    `RawEvents == ${tla(trace)}`,
    `GreyBox == ${tla(greyBox)}`,
    `Goal == ${goal}`,
    `CallLabels == ${tla(callLabels)}`,
    '====',
  ].join('\n');
}

function matches(trace, steps, greyBox, callLabels) {
  return withScratch('react-tla-observation-', scratch => {
    for (const file of ['UpdateQueue.tla', 'UpdateQueueRefinement.tla', 'TraceUpdateQueue.tla']) {
      cpSync(new URL(file, assets), join(scratch, file));
    }
    cpSync(new URL('../../../public/contracts/UpdateQueueContract.tla', assets), join(scratch, 'UpdateQueueContract.tla'));
    writeFileSync(join(scratch, 'TraceTypes.tla'), loadTraceTypes().tla);
    cpSync(new URL('TraceUpdateQueue.trace.cfg', assets), join(scratch, 'Trace.cfg'));

    function accepts(goal) {
      writeFileSync(join(scratch, 'QueueObservation.tla'),
        queueObservation(trace, steps, greyBox, callLabels, goal) + '\n');
      const result = checkModule('TraceUpdateQueue.tla', 'Trace.cfg', scratch);
      if (reachedTraceAcceptance(result, { rows: goal, hidden: true })) return true;
      if (completedModelCheck(result)) return false;
      throw new Error(`Trace checker failed: ${result.output}`);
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
  });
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
  let working = false;
  for (const step of steps) {
    // Validate the original edges before eliminating adjacent yield/run
    // pairs. TraceUpdateQueue!Observe cannot check an erased idle yield.
    if (step.op === 'run') {
      if (working) throw new Error('Nested queue run');
      working = true;
    } else if (step.op === 'yield' || step.op === 'drain') {
      if (!working) throw new Error('Queue stopped outside a run');
      working = false;
    }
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
  // Splitting a batch preserves the original sequence numbers. The first
  // event can have an offset, but subsequent events must be consecutive.
  let next = trace[0]?.seq;
  for (const event of trace) {
    const name = event.event;
    const schema = typeof name === 'string' && Object.hasOwn(fields, name) && fields[name];
    const keys = Object.keys(event);
    if (!schema || Array.isArray(event) || keys.length !== Object.keys(schema).length + 1 ||
        keys.some(key => key !== 'event' && !Object.hasOwn(schema, key))) {
      throw new Error(`Unexpected trace record: ${name}`);
    }
    for (const [field, type] of Object.entries(schema)) {
      const value = event[field];
      if (typeof value !== type ||
          (type === 'number' && (!Number.isInteger(value) || value < 0 || value > 0x7fffffff)) ||
          (field === 'seq' && value !== next)) {
        throw new Error(`Invalid trace field: ${name}.${field}`);
      }
      // A cache hit bypasses RawEvents serialization. Use the same literal
      // check for control characters and unmatched UTF-16 surrogates.
      if (type === 'string' && /[^ -~]/.test(value)) tla(value);
    }
    next++;
  }
}

export function makeTraceChecker({
  model = readFileSync(new URL('UpdateQueue.tla', assets), 'utf8'),
  source = readFileSync(new URL('TraceUpdateQueue.tla', assets), 'utf8'),
  contract = readFileSync(new URL('../../../public/contracts/UpdateQueueContract.tla', assets), 'utf8'),
  seed = 0,
} = {}) {
  const refinement = readFileSync(new URL('UpdateQueueRefinement.tla', assets), 'utf8');
  const config = readFileSync(new URL('TraceUpdateQueue.trace.cfg', assets), 'utf8');
  const { tla: schema, json: fields } = loadTraceTypes();
  const cache = new Map();
  return async (trace, variant) => {
    const greyBox = variant.source === 'main';
    const publications = trace.filter(({ event }) => event === 'host:queue-publication').map(({ value }) => value);
    try {
      const projected = project(trace, greyBox, variant.mode === 'development', fields);
      const { steps, callLabels } = normalize(projected.steps, projected.callLabels, greyBox);
      const signature = JSON.stringify([greyBox, steps, callLabels]);
      if (cache.has(signature)) return { accepted: cache.get(signature), publications, observedCalculations: projected.observedCalculations };
      const observation = queueObservation(trace, steps, greyBox, callLabels, steps.length);
      const result = await check({
        source, config, seed: BigInt(seed), workers: 1,
        loadModule: (name) => ({ UpdateQueue: model, UpdateQueueContract: contract, UpdateQueueRefinement: refinement,
          TraceTypes: schema, QueueObservation: observation })[name],
      });
      const accepted = hostTraceAccepted(result, 'Trace');
      if (accepted) checkTraceCursor(result, { rows: steps.length, start: 0, hidden: true });
      cache.set(signature, accepted);
      return { accepted, publications, observedCalculations: projected.observedCalculations };
    } catch (error) {
      return { accepted: false, publications, finding: error.message };
    }
  };
}
