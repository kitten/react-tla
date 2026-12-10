import { readFileSync } from 'node:fs';
import { check } from '../../../scripts/model-check.mjs';

const assets = new URL('./', import.meta.url);
const renderModel = readFileSync(new URL('RenderPhase.tla', assets), 'utf8');
const hostRender = readFileSync(new URL('HostRender.tla', assets), 'utf8');
const hostConfig = [
  'INIT HostInit',
  'NEXT HostNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANTS WellTyped NeverAccepted',
  '',
].join('\n');
const blank = {
  op: 'begin', flag: false, className: 'none', size: 1, phase: 'idle',
  level: '', input: '', logCount: 0, pending: false,
};

function record(step) {
  const value = { ...blank, ...step };
  const body = Object.entries(value).map(([name, entry]) => {
    const printed = typeof entry === 'boolean' ? (entry ? 'TRUE' : 'FALSE') : JSON.stringify(entry);
    return `${name} |-> ${printed}`;
  }).join(', ');
  return `[${body}]`;
}

export function renderViews(trace) {
  return trace.filter((event) => event.event === 'host:render-view').map(
    ({ input, log, pending, published, fallback }) => ({ input, log, pending, published, fallback }),
  );
}

export const renderOutsideBound = { constant: 'MaxAttempts', value: 2 };

const chain = [3, 2, 1];

export function renderScript(views) {
  const steps = [];
  let attempt = 0;
  let phase = 'idle';
  let yieldEnabled = false;
  const outside = () => ({ steps, outside: true, outsideBound: renderOutsideBound });
  const open = (className) => {
    if (className === 'd1' && !yieldEnabled) {
      steps.push({ op: 'set-yield', flag: true });
      yieldEnabled = true;
    }
    steps.push({ op: phase === 'paused' ? 'restart' : 'start', className, size: chain.length + 1 });
    attempt += 1;
    phase = 'open';
  };
  const begin = (levels) => {
    for (const level of levels) steps.push({ op: 'begin', level });
  };
  const finish = (levels, completion = { op: 'complete' }) => {
    begin(levels);
    // Publication proves the unlogged host leaf was visited.
    begin(['host']);
    steps.push(completion);
    phase = 'finished';
  };
  for (const view of views) {
    if (phase === 'unwound') return { steps, unwindSuffix: true };
    if (!['slice', 'sync', 'flush', 'throw'].includes(view.input) ||
        typeof view.log !== 'string' || ![view.pending, view.published, view.fallback].every(v => v === 0 || v === 1)) {
      return { steps, invalid: true };
    }
    const paused = phase === 'paused';
    const { input, log, pending, published, fallback } = view;
    const levels = log === '' ? [] : log.split(',');
    if (fallback) {
      if (input !== 'throw' || pending || !published || levels.length !== 2 * chain.length ||
          !levels.slice(chain.length).every((level, i) => level === levels[i])) return { rejected: true };
      if (attempt === renderOutsideBound.value) return outside();
      open('sync');
      begin(levels.slice(0, chain.length));
      steps.push({ op: 'unwind' });
      phase = 'unwound';
    } else if (published && paused && input !== 'sync') {
      // Preserve the budget, log count and pending bit for HostRender.
      steps.push({ op: 'resume' });
      finish(levels, { op: 'complete-deferred', input, logCount: levels.length, pending: Boolean(pending) });
    } else if (published) {
      if (input !== 'sync' || pending !== Number(paused)) return { rejected: true };
      if (attempt === renderOutsideBound.value) return outside();
      open('sync');
      finish(levels);
    } else if (pending) {
      if (input !== 'slice' || levels.length !== 1) return { rejected: true };
      if (!paused && attempt === renderOutsideBound.value) return outside();
      if (paused) steps.push({ op: 'resume' });
      else open('d1');
      begin(levels);
      steps.push({ op: 'yield' });
      phase = 'paused';
    } else if (input !== 'flush' || paused || levels.length) {
      return { rejected: true };
    }
    steps.push({ op: 'expect', phase });
  }
  return { steps };
}

const cache = new Map();

export async function checkRenderTrace(views) {
  const key = JSON.stringify(views);
  if (cache.has(key)) return cache.get(key);
  const result = await checkRenderViews(views);
  cache.set(key, result);
  return result;
}

async function checkRenderViews(views) {
  const script = renderScript(views);
  if (script.rejected) return { accepted: false };
  if (script.invalid) return { accepted: false, invalid: true };
  if (!script.steps.length) return { accepted: false, invalid: true };
  const observation = [
    '---- MODULE RenderObservation ----',
    'EXTENDS Sequences',
    `Steps == <<${script.steps.map(record).join(',\n  ')}>>`,
    'Goal == Len(Steps)',
    '====',
    '',
  ].join('\n');
  const result = await check({
    source: hostRender,
    config: hostConfig,
    workers: 1,
    loadModule: (name) => ({ RenderPhase: renderModel, RenderObservation: observation })[name],
  });
  const accepted = result.status === 'invariant-violation' && result.violation?.name === 'NeverAccepted';
  if (!accepted && result.status !== 'success') {
    throw new Error(`Render trace checker ${result.status}: ${result.failure?.message ?? result.violation?.name}`);
  }
  if (accepted && script.outside) return { accepted: false, outside: true, outsideBound: script.outsideBound };
  if (accepted && script.unwindSuffix) return { accepted: false, unwindSuffix: true };
  return { accepted };
}
