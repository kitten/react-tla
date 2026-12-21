import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkStrictEvidence } from './strict-evidence.mjs';

const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
function saved(area, build = 'black-box-19.3.1', mode = 'development') {
  const url = new URL(`../../conformance/reports/${build}-${mode}.json`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8')).checks.filter(row => row.id.startsWith(area + '/'));
}

function reject(row, corrupt) {
  const copy = structuredClone(row);
  corrupt(copy);
  expect(() => checkStrictEvidence([copy])).toThrow('Invalid strict evidence: ' + row.id);
}

test('DOM events require the matching suite and negative control in every build', () => {
  for (const build of ['black-box-19.3.1', 'grey-box-' + pin]) {
    for (const mode of ['development', 'production']) {
      const rows = saved('dom-events', build, mode);
      expect(rows).toHaveLength(5);
      checkStrictEvidence(rows);
      for (const [i, row] of rows.entries()) {
        reject(row, copy => { copy.observed = rows[(i + 1) % rows.length].observed; });
        reject(row, copy => { copy.observed = copy.observed.split(' and ')[0]; });
      }
    }
  }
});
