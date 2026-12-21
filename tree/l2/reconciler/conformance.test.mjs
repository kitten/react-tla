import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { cases, project, replay } from './conformance.mjs';

async function capture(steps) {
  const { trace } = await run({ source: 'release', mode: 'production', hostMode: 'mutation',
    leaf: 'reconciler', fixture: { steps } });
  return trace.filter(e => e.event === 'host:reconciler').map(e => ({ ...e, data: JSON.parse(e.data) }));
}

test('resume consumes the actual second reader before publication', async () => {
  const inputs = cases['resume-keyed-move'];
  const events = await capture(inputs);
  project(inputs, events);
  const i = events.findLastIndex(e => e.op === 'read');
  const read = events[i];
  for (const invalid of [
    events.toSpliced(i, 1),
    events.with(i, { ...read, data: { ...read.data, snapshot: 1 } }),
    events.with(i, { ...read, data: { ...read.data, value: 0 } }),
    events.toSpliced(i, 2, events[i + 1], read),
    [...events, read],
    [...events.slice(i - 1), ...events.slice(0, i - 1)],
  ]) expect(() => project(inputs, invalid)).toThrow();
});

test('a blocked drain observes one suspension for the deferred request', async () => {
  const inputs = cases['wait-ping-and-move'];
  const events = await capture(inputs);
  project(inputs, events);
  const i = events.findIndex(e => e.op === 'suspend');
  expect(() => project(inputs, events.with(i, { ...events[i], data: 1 }))).toThrow();
  expect(() => project(inputs, events.toSpliced(i, 0, events[i]))).toThrow();
});

test('lifetime renaming preserves the multiplicity and presence of observed names', async () => {
  const inputs = cases['uninterrupted-move'];
  const events = await capture(inputs);
  const duplicate = structuredClone(events);
  duplicate.at(-1).data.attached.push(duplicate.at(-1).data.attached[0]);
  expect(() => project(inputs, duplicate)).toThrow('Duplicate attached lifetime');
  const missing = structuredClone(events);
  for (const entry of missing) {
    if (entry.op === 'publish' || entry.op === 'end') {
      entry.data.attached = entry.data.attached.map(id => id === 1 ? null : id);
      for (const child of entry.data.frame.children) if (child[1] === 1) child[1] = null;
    }
    if (entry.op === 'attach' && entry.data === 1) entry.data = null;
  }
  expect(() => project(inputs, missing)).toThrow('Invalid child lifetime');
});

test('the final reconciler view must settle the passive callbacks of its publication', async () => {
  const inputs = cases['resume-keyed-move'];
  const events = await capture(inputs);
  await replay(project(inputs, events).steps);
  const dropped = events.filter(e =>
    !(e.step === inputs.length && e.op === 'effect' && e.data.kind.startsWith('passive-')));
  await expect(replay(project(inputs, dropped).steps)).rejects.toThrow('did not reach acceptance');
});
