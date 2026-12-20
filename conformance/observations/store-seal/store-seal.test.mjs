import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { runSchedule } from './probe.mjs';
import { tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { replay } from '../store-registration/trace.mjs';

const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';
const batch = value => [['left', value], ['right', value]];
const previous = {payload: 'previous', batch: batch('v0')};

function checkPublication(publication, value, live = value) {
  expect(publication).toEqual({
    event: 'publish', live, samePrimary: true,
    screen: {payload: 'ready', batch: batch(value)},
  });
}

function fresh(publication) {
  return publication.screen.batch.every(([, value]) => value === publication.live);
}

// Match the observed prefix up to the first target publication. The later
// repair cannot supply missing evidence for this particular frame.
async function matchFirst(fulfillment, events, reads, publication) {
  const at = events.indexOf('write');
  const retry = at >= 0 && at < events.indexOf('prepare');
  const late = at > events.indexOf('prepare');
  const values = tla(publication.screen.batch.map(([, value]) => value));
  const live = tla(publication.live);
  const read = ([slot, value]) => {
    const index = slot === 'left' ? 1 : 2;
    return String.raw`Read /\ Len(samples') = ${index} /\ samples'[${index}].value = ${tla(value)}`;
  };
  const first = reads.slice(0, 2).map(read);
  if (fulfillment) {
    const payload = tla(publication.screen.payload);
    const prefix = [
      'Start("transition", FALSE, <<>>)', 'ShowWaiting', 'WakeCurrent(1)',
      `Settle("fulfilled", ${tla(fulfillment.payload)})`, ...first,
      ...(retry ? ['Write', 'Retry', ...reads.slice(2).map(read)] : []),
      ...(late ? ['Write', 'Notify'] : []),
    ];
    const check = (hostValue, accepted) =>
      replay('CompositionResource', 'CONSTANTS Width = 1 RouteDepth = 1', [
        ...prefix,
        String.raw`Commit /\ version = ${live} /\ published'.values = ${values} /\ visible'.value = ${hostValue}`,
      ], accepted);
    await check(payload, !late);
    if (!late) await check(tla('0'), false);
  } else {
    const steps = ['Submit', ...first, ...(retry ? ['Write'] : []),
      String.raw`Review /\ review'.retry = ${tla(retry)}`, 'Seal'];
    const bounds = 'CONSTANTS LastVersion = 1 MaxCommits = 2';
    if (late) await replay('StoreCut', bounds, [...steps, 'Write'], false);
    await replay('StoreCut', bounds, [...steps,
      String.raw`Publish /\ Token = ${live} /\ screen'.values = ${values}`], !late);
  }
}

test('prepared artifacts match the selected pin', () => {
  for (const path of ['react.sha', '.react/built.sha']) {
    expect(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8').trim()).toBe(pin);
  }
});

for (const source of ['main', 'release']) {
  for (const resource of [false, true]) {
    for (const schedule of ['quiet', 'before-review', 'after-seal', 'fenced']) {
      test(`${source} ${resource ? 'CompositionResource' : 'StoreCut'} ${schedule}`, async () => {
        const {version, trace} = await runSchedule(source, resource, schedule);
        expect(version).toBe(source === 'main' ? '19.3.0' : '19.3.1');
        const publications = trace.filter(row => row.event === 'publish');
        const [seed, first, ...later] = publications;
        expect(seed.screen).toEqual(previous);
        const throughFirst = trace.slice(trace.indexOf(seed) + 1, trace.indexOf(first));
        const events = throughFirst.map(row => row.event);
        const prepare = throughFirst.find(row => row.event === 'prepare');
        const writes = trace.filter(row => row.event === 'write');
        const reviews = throughFirst.filter(row => row.event === 'review');
        const readBatch = throughFirst.filter(row => row.event === 'read')
          .map(({slot, target, value}) => {
            expect(target).toBe(true);
            return [slot, value];
          });

        expect(prepare.screen).toEqual(previous);
        const fulfilled = throughFirst.filter(row => row.event === 'fulfilled');
        if (resource) {
          expect(throughFirst.find(row => row.event === 'blocked').screen).toEqual(previous);
          expect(events.indexOf('resource-read')).toBeGreaterThanOrEqual(0);
          expect(events.indexOf('resource-read')).toBeLessThan(events.indexOf('blocked'));
          expect(events.indexOf('blocked')).toBeLessThan(events.indexOf('resolve'));
          expect(events.lastIndexOf('resource-read')).toBeGreaterThan(events.indexOf('resolve'));
          expect(events.indexOf('resolve')).toBeLessThan(events.indexOf('read'));
          expect(events.indexOf('fulfilled')).toBeGreaterThan(events.indexOf('resolve'));
          expect(events.indexOf('fulfilled')).toBeLessThan(events.indexOf('read'));
          expect(fulfilled.map(row => row.payload)).toEqual(
            schedule === 'before-review' ? ['ready', 'ready'] : ['ready']);
          if (source === 'main') {
            expect(throughFirst.find(row => row.event === 'suspense-ping').ticket).toBe('target');
            expect(events.indexOf('resolve')).toBeLessThan(events.indexOf('suspense-ping'));
          }
        } else expect(fulfilled).toEqual([]);
        expect(writes).toHaveLength(schedule === 'quiet' ? 0 : 1);
        if (writes.length) expect(writes[0]).toMatchObject({live: 'v1', listeners: 2});

        if (source === 'main') {
          // commitRoot entry is the selected-work marker. prepare is a later
          // renderer callback, and the actual host tree is still the old one.
          expect(events.indexOf('commit')).toBeGreaterThan(events.lastIndexOf('review'));
          expect(events.indexOf('prepare')).toBeGreaterThan(events.indexOf('commit'));
          expect(reviews.map(({before, current}) => [before, current])).toEqual(
            schedule === 'before-review' ? [['v0', 'v1']] : [['v0', 'v0'], ['v0', 'v0']],
          );
        } else {
          expect(reviews).toEqual([]);
        }

        if (schedule === 'before-review') {
          expect(readBatch).toEqual([...batch('v0'), ...batch('v1')]);
          const writeIndex = events.indexOf('write');
          expect(events.slice(0, writeIndex).filter(event => event === 'read')).toHaveLength(2);
          expect(events.slice(writeIndex + 1).filter(event => event === 'read')).toHaveLength(2);
          if (source === 'main') expect(events.indexOf('write')).toBeLessThan(events.indexOf('review'));
          checkPublication(first, 'v1');
        } else {
          expect(readBatch).toEqual(batch('v0'));
          checkPublication(first, 'v0', schedule === 'after-seal' ? 'v1' : 'v0');
        }

        // The real negative control violates freshness while preserving the
        // ordered coherent pair and, for Suspense, the fulfilled payload.
        expect(fresh(first)).toBe(schedule !== 'after-seal');
        await matchFirst(fulfilled[0], events, readBatch, first);
        if (schedule === 'after-seal') {
          expect(events.indexOf('write')).toBeGreaterThan(events.indexOf('prepare'));
        }
        if (schedule === 'fenced') {
          expect(events.indexOf('defer')).toBeGreaterThan(events.indexOf('prepare'));
          expect(trace.indexOf(writes[0])).toBeGreaterThan(trace.indexOf(first));
        }
        if (schedule === 'after-seal' || schedule === 'fenced') {
          expect(later).toHaveLength(1);
          checkPublication(later[0], 'v1');
        } else {
          expect(later).toEqual([]);
        }
      });
    }
  }
}
