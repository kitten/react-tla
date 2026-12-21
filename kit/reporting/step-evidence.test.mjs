import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkStrictEvidence } from './strict-evidence.mjs';

function* saved(area) {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
  for (const build of ['black-box-19.3.1', 'grey-box-' + pin]) {
    for (const mode of ['development', 'production']) {
      const url = new URL(`../../conformance/reports/${build}-${mode}.json`, import.meta.url);
      const { checks } = JSON.parse(readFileSync(url, 'utf8'));
      yield checks.filter(row => row.id.startsWith(area + '/') && row.status === 'PASS');
    }
  }
}

function reject(row, corrupt) {
  const copy = structuredClone(row);
  corrupt(copy);
  expect(() => checkStrictEvidence([copy])).toThrow('Invalid strict evidence: ' + row.id);
}

test('saved Strict Mode samples bind the publication, effects, window and internal observations to each step', () => {
  for (const rows of saved('strict-mode')) {
    expect(rows).toHaveLength(12);
    checkStrictEvidence(rows);
    for (const row of rows) {
      reject(row, copy => { copy.observed[0].trace = []; });
      reject(row, copy => { copy.observed[0].trace[0] = ['cleanup', ['layout', 7]]; });
      reject(row, copy => { copy.observed.at(-1).value = 999; });
      if (row.observed[0].internal) reject(row, copy => { copy.observed[0].internal.pending = [2]; });
      const write = row.observed[0].trace.findIndex(([op]) => op === 'write');
      if (write >= 0) reject(row, copy => { copy.observed[0].trace[write][1][1] = 1; });
    }
  }
});

test('ordinary task views distinguish cancellation, lane ownership and source-specific promotion', () => {
  for (const rows of saved('root-schedule')) {
    const tasks = rows.filter(row => row.observed);
    expect(tasks).toHaveLength(18);
    checkStrictEvidence(tasks);
    for (const row of tasks) {
      reject(row, copy => { copy.observed[0] = { op: 'microtask' }; });
      reject(row, copy => { copy.observed[0].pending = -1; });
      reject(row, copy => { copy.observed[0].root = 'r99'; });
      reject(row, copy => { copy.observed.at(-1).task1 = !copy.observed.at(-1).task1; });
      reject(row, copy => { copy.observed.at(-1).lanes2 ^= 256; });
      if (row.observed.length > 1) reject(row, copy => { copy.observed.reverse(); });
      if (row.id.includes('/claimed-')) reject(row, copy => {
        copy.source = row.source === 'main' ? 'release' : 'main';
      });
    }
  }
});

test('gesture host receipts require causal walks, lane owners and matching scheduler and drain logs', () => {
  for (const rows of saved('root-schedule')) {
    const runs = rows.filter(row => row.walks);
    checkStrictEvidence(runs);
    const first = runs.find(row => row.walks[0]?.length);
    reject(first, copy => { copy.walks[0][0] = null; });
    reject(first, copy => { copy.walks[0][0].r1 = { lanes: 0, task: true }; });
    reject(first, copy => { copy.walks[0][0].log = ['r2:unknown']; });
    reject(first, copy => { copy.walks[0][0].gesture = !copy.walks[0][0].gesture; });
    reject(first, copy => { copy.walks[0] = []; });
    const flush = runs.find(row => row.flushes?.length);
    reject(flush, copy => { copy.flushes[0] = null; });
    reject(flush, copy => { copy.flushes[0].pending = 1; });
    reject(flush, copy => { copy.flushes[0].schedulerGesture++; });
    const slice = runs.find(row => row.slices?.length);
    reject(slice, copy => { copy.slices[0] = {}; });
    reject(slice, copy => { copy.slices[0].drainLog = 'stale'; });
    reject(slice, copy => { copy.slices[0].root = 'r99'; });
    reject(slice, copy => { delete copy.slices[0].sameTask; });
    const empty = runs.find(row => row.id.startsWith('root-schedule/rr8-m2-empty/'));
    expect(empty.walks).toEqual([]);
    reject(empty, copy => { copy.slices[0].sameTask = true; });
  }
});

test('a solo update fixes the first walk and the first scheduler turn', () => {
  for (const rows of saved('root-schedule')) {
    const sample = id => rows.find(row => row.id.startsWith('root-schedule/' + id + '/'));
    const concurrent = sample('sweep-tracked-concurrent-one');
    reject(concurrent, copy => { copy.slices[0].sameTask = false; copy.slices[0].task1 = false; });
    reject(concurrent, copy => { copy.slices = sample('sweep-tracked-concurrent-paint').slices; });
    const ordinary = sample('sweep-tracked-default-full');
    reject(ordinary, copy => { copy.flushes[0].log = copy.flushes[0].schedulerLog = ''; });
    if (ordinary.source === 'main') {
      const gesture = sample('gesture-schedules-task');
      reject(gesture, copy => { copy.walks[0][0].r1.task = false; });
      reject(gesture, copy => { copy.walks[0][0].r1 = { lanes: 0, task: false }; });
      reject(gesture, copy => { copy.walks[0].push(copy.walks[0][0]); });
    }
  }
});

test('pinned gesture walks and detached callbacks agree with the live fixture predictions', () => {
  for (const rows of saved('root-schedule')) {
    if (rows[0].source !== 'main') continue;
    const sample = id => rows.find(row => row.id.startsWith('root-schedule/' + id + '/'));
    const local = sample('sweep-default-local-blocking-one');
    reject(local, copy => { copy.walks[0].push(copy.walks[0].at(-1)); });
    reject(local, copy => { copy.walks[0].at(-1).r1.task = false; });
    const same = sample('gesture-same-event-discrete');
    reject(same, copy => { copy.walks.at(-1)[0].log = []; });
    reject(same, copy => { copy.walks[0].splice(1); });
    reject(sample('gesture-other-root-renders'), copy => { copy.walks.at(-1).at(-1).r1.task = true; });
    reject(sample('gesture-ordinary-keeps-detached-transition-task'), copy => {
      copy.flushes = sample('gesture-suspends-transition-task').flushes;
    });
  }
});
