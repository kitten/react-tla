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
