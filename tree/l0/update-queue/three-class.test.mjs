import { expect, test } from 'vitest';
import { run } from '../../../kit/replay/run.mjs';
import { checkObservations } from '../../../src/models/replay/check-observations.mjs';
import { makeTraceChecker } from './checks.mjs';

const check = makeTraceChecker();

function fixture(cut) {
  const steps = [];
  for (const id of [1, 2]) {
    steps.push({ op: 'update', priority: 'transition', group: id === 1 ? 'transition-a' : 'transition-b', id });
    if (cut === id) steps.push({ op: 'yield' });
  }
  steps.push({ op: 'update', priority: 'sync', id: 3 });
  return { position: null, steps };
}

// The two transition groups are inputs. Only the pin exposes their actual lane bits.
function project(events, cut, source) {
  const renders = events.filter(e => e.event === 'react:queue-render');
  if (source === 'main') {
    expect(renders).toHaveLength(cut ? 3 : 2);
    const [urgent, rebased] = renders.slice(-2);
    const lanes = JSON.parse(urgent.queued).map(([id, lane]) => [id, lane]);
    const first = lanes[0][1], second = lanes[1][1];
    expect(first).toBeGreaterThan(0);
    expect(second).toBeGreaterThan(0);
    expect(first & second).toBe(0);
    expect(lanes).toEqual([[1, first], [2, second], [3, 2]]);
    expect(urgent.classes).toBe(2);
    expect(rebased.classes).toBe(first | second);
    if (cut) expect(renders[0].classes).toBe(cut === 1 ? first : first | second);
  } else expect(renders).toEqual([]);

  const requests = events.filter(e => e.event === 'host:queue-request');
  const frames = events.filter(e => e.event === 'host:queue-publication');
  const history = [];
  const trace = [{ state: { nextId: 1, screen: [] } }];
  for (const { id, kind, priority } of requests) {
    history.push({ id, kind, lane: priority === 'sync' ? 'sync' : 'deferred-' + id, adjustments: [] });
    trace.push({ state: { history: [...history], nextId: id + 1, rendering: cut > 0 && id > cut } });
    if (id === cut) trace.push({ state: { rendering: true, nextId: id + 1 } });
  }
  if (cut) trace.push({ state: { rendering: false, screen: [] } });
  for (const [index, frame] of frames.slice(1).entries()) {
    const wipIncludedClasses = index === 0 ? ['sync'] : ['deferred-1', 'deferred-2'];
    trace.push({ state: { rendering: true, wipIncludedClasses } });
    trace.push({ state: { rendering: false, screen: Array.from(frame.value, Number) } });
  }
  trace.at(-1).state.curBaseQueue = [];
  return trace;
}

for (const source of ['main', 'release']) for (const mode of ['development', 'production']) {
  for (const hostMode of ['mutation', 'persistence']) {
    test(`three-class interruption ${source} ${mode} ${hostMode}`, async () => {
      const variant = { source, mode, hostMode };
      for (const cut of [0, 1, 2]) {
        const { trace: batch } = await run({ ...variant, cases: [fixture(cut)] });
        expect(batch[0].event).toBe('host:queue-case');
        const events = batch.slice(1);
        const result = await check(events, variant);
        expect(result).toMatchObject({ accepted: true, publications: ['', '3', '123'] });
        // Corrupt the final publication and the drain together. A comparison
        // of those observations alone would still accept the lost update.
        const corrupted = structuredClone(events);
        for (const event of ['host:queue-publication', 'host:queue-drain']) {
          const last = corrupted.findLast(entry => entry.event === event);
          expect(last.value).toBe('123');
          last.value = '13';
        }
        const rejected = await check(corrupted, variant);
        expect(rejected.finding).toBeUndefined();
        expect(rejected.accepted).toBe(false);

        const trace = project(events, cut, source);
        const lost = structuredClone(trace);
        lost.at(-1).state.screen = [1, 3];
        const early = structuredClone(trace);
        early.at(-3).state.screen = [2, 3];
        checkObservations('l0/update-queue/UpdateQueueThreeClass', [trace], { rejects: [lost, early] });
      }
    }, 30000);
  }
}
