import { performance } from 'node:perf_hooks';
import { makeTraceChecker } from '../tree/l0/update-queue/checks.mjs';
import { run } from './run.mjs';

export const bound = 4;
export const alphabet = [
  'urgent', 'transition-a', 'transition-b', 'eager', 'value', 'adjust',
  'yield', 'restart', 'commit', 'flush',
];

export function* sequences(limit = bound) {
  let level = [[]];
  yield level[0];
  for (let length = 1; length <= limit; length++) {
    level = level.flatMap((prefix) => alphabet.map((operation) => [...prefix, operation]));
    yield* level;
  }
}

function stepsFor(sequence) {
  return sequence.map((operation, index) => {
    const id = index + 1;
    switch (operation) {
      case 'urgent': return { op: 'update', priority: 'sync', id };
      case 'transition-a':
      case 'transition-b': return { op: 'update', priority: 'transition', id, group: operation };
      case 'eager': return { op: 'update', priority: 'sync', id, kind: 'identity' };
      case 'value': return { op: 'update', priority: 'sync', id, kind: 'value' };
      case 'adjust': return { op: 'adjust', priority: 'transition', id };
      case 'yield': return { op: 'yield', optional: true };
      case 'restart': return { op: 'clear-adjustment' };
      case 'commit': return { op: 'commit' };
      case 'flush': return { op: 'drain' };
    }
  });
}

export async function* replay(variant, inputs) {
  const batchSize = 128;
  for (let offset = 0; offset < inputs.length; offset += batchSize) {
    const batch = inputs.slice(offset, offset + batchSize);
    const { trace } = await run({ ...variant, cases: batch.map(stepsFor) });
    const cases = [];
    for (const event of trace) {
      if (event.event === 'host:queue-case') {
        if (event.index !== cases.length) throw new Error('Generated case markers out of order');
        cases.push([]);
      } else {
        cases.at(-1).push(event);
      }
    }
    if (cases.length !== batch.length) throw new Error('Generated case count does not match replay');
    for (const [index, events] of cases.entries()) yield { sequence: batch[index], events };
  }
}

function key(sequence) {
  return sequence.join('/');
}

function minimize(sequence, failures) {
  let current = sequence;
  for (let i = 0; i < current.length;) {
    const shorter = current.filter((_, index) => index !== i);
    const original = failures.get(key(current));
    const candidate = failures.get(key(shorter));
    if (candidate && candidate.finding === original.finding && candidate.ruling === original.ruling) {
      current = shorter;
      i = 0;
    } else i++;
  }
  return current;
}

export async function explore(variant, checker = makeTraceChecker(), limit = bound) {
  const started = performance.now();
  const inputs = [...sequences(limit)];
  const failures = new Map();
  for await (const { sequence, events } of replay(variant, inputs)) {
    const result = await checker(events, variant);
    if (!result.accepted) failures.set(key(sequence), { sequence, ...result });
  }
  const minimized = new Map();
  for (const { sequence } of failures.values()) {
    const id = key(minimize(sequence, failures));
    minimized.set(id, failures.get(id));
  }
  return {
    bound: limit, seed: 0, sequences: inputs.length, matched: inputs.length - failures.size,
    mismatches: failures.size, wallMs: Math.round(performance.now() - started),
    counterexamples: [...minimized.values()],
  };
}
