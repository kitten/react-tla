import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkStrictEvidence } from './strict-evidence.mjs';

test('complete grades need the driver evidence and MUST level of each passing fixture', () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
  const file = new URL(`../../conformance/reports/grey-box-${pin}-development.json`, import.meta.url);
  const { checks } = JSON.parse(readFileSync(file));
  checkStrictEvidence(checks);
  for (const [prefix, alter] of [
    ['empty-root/', row => { row.level = row.status = 'INFO'; }],
    ['scheduler/', row => { row.log = []; }],
    ['strict-mode/', row => { row.observed.pop(); }],
    ['reconciler/', row => { delete row.observed; }],
    ['root-schedule/same-root-default-and-discrete/', row => { delete row.observed; }],
    ['update-queue/rebase/', row => { delete row.publications; }],
    ['update-queue/retain-render-adjustments/', row => { row.publications = ['invented']; }],
  ]) {
    const index = checks.findIndex(row => row.id.startsWith(prefix));
    const row = structuredClone(checks[index]);
    alter(row);
    expect(() => checkStrictEvidence(checks.with(index, row))).toThrow('Invalid strict evidence: ' + row.id);
  }
});
