import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';

const assets = new URL('./', import.meta.url);
const blank = {
  op: 'begin', flag: false, className: 'none', size: 1, phase: 'idle',
  pending: false, wantPending: false, full: false, wantFull: false, checkFull: false,
  fallback: false, wantFallback: false,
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
  return trace.filter((event) => event.event === 'host:render-view').map((view) => ({
    op: view.op,
    pending: view.pending === 1,
    full: view.log === '3,2,1' || view.log === '3,2,1,3,2,1',
    fallback: view.fallback === 1,
  }));
}

export function renderScript(views) {
  const steps = [];
  let yielded = false;
  let paused = false;
  let pauses = 0;
  let starts = 0;
  let begun = 0;
  const start = (className) => {
    starts += 1;
    begun = 0;
    if (className !== 'sync' && !yielded) {
      steps.push({ op: 'set-yield', flag: true });
      yielded = true;
    }
    steps.push({ op: 'start', className, size: 3 });
  };
  const finishPaused = () => {
    steps.push({ op: 'resume' });
    while (begun < 3) {
      steps.push({ op: 'begin' });
      begun += 1;
    }
    steps.push({ op: 'complete' });
    begun = 0;
  };
  for (const view of views) {
    if (view.op === 'unwind') {
      if (!paused) start('sync');
      if (paused) steps.push({ op: 'unwind' });
      else steps.push({ op: 'begin' }, { op: 'unwind' });
      steps.push({ op: 'expect', phase: 'unwound', wantPending: false, checkFull: false, wantFallback: true,
        pending: view.pending, full: view.full, fallback: view.fallback });
      return { steps, outside: false, invalid: false };
    }
    if (view.op === 'begin' || view.op === 'restart') {
      if (paused) finishPaused();
      else {
        start('sync');
        while (begun < 3) {
          steps.push({ op: 'begin' });
          begun += 1;
        }
        steps.push({ op: 'complete' });
        begun = 0;
      }
      steps.push({ op: 'expect', phase: 'finished', wantPending: false, wantFull: true, checkFull: !paused, wantFallback: false,
        pending: view.pending, full: view.full, fallback: view.fallback });
      paused = false;
    } else if (view.op === 'yield') {
      if (pauses >= 2) return { steps, outside: true, invalid: false };
      if (!paused) {
        start('d1');
        steps.push({ op: 'begin' });
        begun = 1;
      } else {
        steps.push({ op: 'resume' }, { op: 'begin' });
        begun += 1;
      }
      pauses += 1;
      steps.push({ op: 'yield' });
      steps.push({ op: 'expect', phase: 'paused', wantPending: true, wantFull: false, checkFull: true, wantFallback: false,
        pending: view.pending, full: view.full, fallback: view.fallback });
      paused = true;
    } else if (view.op === 'complete') {
      if (!paused) continue;
      finishPaused();
      steps.push({ op: 'expect', phase: 'finished', wantPending: false, checkFull: false, wantFallback: false,
        pending: view.pending, full: view.full, fallback: view.fallback });
      paused = false;
    } else return { steps: [], outside: false, invalid: true };
  }
  return { steps, outside: starts > 2, invalid: false };
}

const cache = new Map();

export function checkRenderTrace(views) {
  const key = JSON.stringify(views);
  if (cache.has(key)) return cache.get(key);
  const result = checkRenderViews(views);
  cache.set(key, result);
  return result;
}

function checkRenderViews(views) {
  const script = renderScript(views);
  if (script.invalid) return { accepted: false, invalid: true };
  if (script.outside) return { accepted: false, outside: true };
  if (!script.steps.length) return { accepted: views.every((view) => view.op === 'complete' && !view.pending) };
  const scratch = mkdtempSync(join(tmpdir(), 'react-tla-render-'));
  try {
    cpSync(new URL('RenderPhase.tla', assets), join(scratch, 'RenderPhase.tla'));
    cpSync(new URL('HostRender.tla', assets), join(scratch, 'HostRender.tla'));
    writeFileSync(join(scratch, 'RenderObservation.tla'), [
      '---- MODULE RenderObservation ----',
      'EXTENDS Sequences',
      `Steps == <<${script.steps.map(record).join(',\n  ')}>>`,
      'Goal == Len(Steps)',
      '====',
      '',
    ].join('\n'));
    writeFileSync(join(scratch, 'Host.cfg'), [
      'INIT HostInit',
      'NEXT HostNext',
      'CHECK_DEADLOCK FALSE',
      'INVARIANTS WellTyped NeverAccepted',
      '',
    ].join('\n'));
    const { status, output } = checkModule('HostRender.tla', 'Host.cfg', scratch);
    const accepted = status !== 0 && /Invariant NeverAccepted is violated/.test(output);
    return { accepted, output };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}
