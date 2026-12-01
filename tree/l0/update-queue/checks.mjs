import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';

const assets = new URL('./', import.meta.url);
const SYNC_LANE = 2;
const TRANSITION_LANES = 0x3fff00;
const types = new URL('../../../harness/generated/TraceTypes.tla', import.meta.url);

function laneOf(mask) {
  if (mask === 0) return 'none';
  if (mask === SYNC_LANE) return 'sync';
  if ((mask & ~TRANSITION_LANES) === 0 && (mask & (mask - 1)) === 0) return 'transition';
  throw new Error(`Unexpected queue update lane: ${mask}`);
}

function planOf(mask) {
  const sync = (mask & SYNC_LANE) !== 0;
  const transition = (mask & TRANSITION_LANES) !== 0;
  if ((mask & ~(TRANSITION_LANES | SYNC_LANE)) !== 0 || (!sync && !transition)) {
    throw new Error(`Unexpected queue render lanes: ${mask}`);
  }
  return sync && transition ? 'both' : sync ? 'sync' : 'transition';
}

function project(trace, greyBox, development) {
  const steps = [];
  const observations = { renders: 0, commits: 0, roots: 0, profilerCommits: 0 };
  let mounted = false;
  let renderLanes, commitLanes, rootState, publication;
  let renderedHook = false;
  const callOrder = new Map();
  const register = (label) => {
    if (callOrder.has(label)) throw new Error(`Repeated queue call label: ${label}`);
    const id = callOrder.size + 1;
    callOrder.set(label, id);
    return id;
  };
  const idOf = (label) => {
    if (!callOrder.has(label)) throw new Error(`Unknown queue call label: ${label}`);
    return callOrder.get(label);
  };
  const valueOf = (value) => Array.from(value, (label) => idOf(Number(label)));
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
        steps.push({ op: 'request', id: register(data.id), priority: data.priority, kind: data.kind });
        break;
      case 'react:queue-render': {
        observations.renders++;
        renderedHook = true;
        const queued = JSON.parse(data.queued).map(([id, lane, eager, state]) =>
          [idOf(id), laneOf(lane), eager, eager ? valueOf(state) : []]);
        steps.push({ op: 'render', plan: planOf(renderLanes), value: valueOf(data.base), queued });
        break;
      }
      case 'host:queue-adjustment':
        steps.push({ op: 'adjustment', id: register(data.id) });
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
        steps.push({ op: 'root-commit', plan: planOf(commitLanes), renderedHook,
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
  if (greyBox && (!observations.renders || observations.roots < 2 || observations.roots !== observations.commits ||
      rootState.pendingLanes !== 0 || rootState.suspendedLanes !== 0 || rootState.pingedLanes !== 0 ||
      (development && observations.profilerCommits !== observations.commits))) {
    throw new Error('Missing queue, DevTools or profiler observations');
  }
  return { steps, observations };
}

function tla(value) {
  if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number' && Number.isSafeInteger(value)) return String(value);
  if (typeof value === 'string') return JSON.stringify(value);
  return `[${Object.entries(value).map(([name, entry]) => `${name} |-> ${tla(entry)}`).join(', ')}]`;
}

function matches(trace, steps, greyBox) {
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-observation-'));
  try {
    for (const file of ['UpdateQueue.tla', 'TraceUpdateQueue.tla']) {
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
  const { steps, observations } = project(trace, greyBox, variant.mode === 'development');
  const publications = trace.filter(({ event }) => event === 'host:queue-publication').map(({ value }) => value);
  return { ...matches(trace, steps, greyBox), publications, ...(greyBox ? { observations } : {}) };
}
