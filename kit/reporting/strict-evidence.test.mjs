import { readFileSync } from 'node:fs';
import { expect, test, vi } from 'vitest';
import * as host from '../host-replay.mjs';
import { gradeDOMEvents } from '../../tree/l3/dom/events/conformance.mjs';
import { evaluateGate } from './allowed.mjs';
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

test('a successful exit without the matching DOM suite result fails live and saved partial grades', async () => {
  const file = new URL('../../conformance/reports/black-box-19.3.1-production.json', import.meta.url);
  const { build, grading, checks } = JSON.parse(readFileSync(file));
  const rows = checks.filter(row => row.id.startsWith('dom-events/'));
  const variant = { source: build.source, mode: build.mode, hostMode: 'mutation' };
  const capture = vi.spyOn(host, 'observeText').mockResolvedValue('');
  try {
    capture.mockResolvedValueOnce(rows[1].observed).mockResolvedValueOnce(rows[1].observed);
    const live = await gradeDOMEvents(variant);
    expect(live.map(row => row.status)).toEqual(['FAIL', 'PASS', 'FAIL', 'FAIL', 'FAIL']);
    const changed = live.map(row => ({ ...row, status: 'PASS', finding: undefined }));
    await expect(evaluateGate(changed, {
      reports: [{ build, grading, checks: changed }], variants: [variant], complete: false,
    }, [{ build, grading, checks: rows }])).rejects.toThrow('Invalid strict evidence');
  } finally {
    capture.mockRestore();
  }
});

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
    ['reconciler/', row => { row.observed = { unrelated: true }; }],
    ['class-components/', row => { row.observed = [null]; }],
    ['class-components/queue-and-composition/', row => { row.observed[0].callbacks.reverse(); }],
    ['class-components/lifecycle/', row => { row.observed[0].observations[1][1][1].pop(); }],
    ['class-components/pure-comparison/', row => { row.observed[2].stateRendered = false; }],
    ['activity/', row => { delete row.observed[0].view; }],
    ['external-store/silent-between-readers-r001/', row => { delete row.ruling; }],
    ['root-schedule/', row => { row.mismatches = 1; }],
    ['root-schedule/same-root-default-and-discrete/', row => { delete row.observed; }],
    ['update-queue/rebase/', row => { delete row.publications; }],
    ['update-queue/rebase/', row => { delete row.observations; }],
    ['update-queue/interrupt/', row => { row.observations.renders--; }],
    ['update-queue/silent-sync-commit/', row => { row.observations.commits--; }],
    ['update-queue/retain-render-adjustments/', row => { row.publications = ['invented']; }],
  ]) {
    const index = checks.findIndex(row => row.id.startsWith(prefix));
    const row = structuredClone(checks[index]);
    alter(row);
    expect(() => checkStrictEvidence(checks.with(index, row))).toThrow('Invalid strict evidence: ' + row.id);
  }
});

test('a passing receipt must retain the actual steps and concrete observations', () => {
  const { checks } = JSON.parse(readFileSync(new URL('../../conformance/reports/black-box-19.3.1-development.json',
    import.meta.url)));
  for (const area of ['effects-refs', 'concurrent-updates', 'core-api', 'dom-resources', 'dom-singletons',
    'dom-host', 'fizz-hydration', 'fizz', 'external-store', 'external-stores', 'render-commit',
    'suspense-transitions', 'noop', 'context-propagation', 'reconciler', 'test-renderer']) {
    const row = checks.find(item => item.id.startsWith(area + '/') && item.status === 'PASS');
    checkStrictEvidence([row]);
    reject(row, copy => {
      const { observed } = copy;
      if (Array.isArray(observed)) {
        copy.observed = observed.map(step => Object.fromEntries(Object.keys(step).map(key => [key, null])));
      } else {
        for (const key in observed) observed[key] = [null];
      }
    });
  }
  const updates = checks.find(item => item.id.startsWith('concurrent-updates/'));
  reject(updates, row => { row.observed.pop(); });
  reject(updates, row => { row.observed[0].op = 'other'; });
});

test('live diagnostics must agree with the queue fixture and its last publication', () => {
  const roots = saved('empty-root');
  const rows = saved('update-queue');
  const row = rows.find(check => check.id.startsWith('update-queue/rebase/'));
  const last = row.publications.at(-1);
  const live = { ...row, expectedDrained: last, observedDrained: last, drainedMatched: true };
  checkStrictEvidence([...roots, live]);
  for (const patch of [
    { observedDrained: 'wrong', drainedMatched: false }, { expectedDrained: null },
    { drainedMatched: false }, { wallMs: 0 },
  ]) {
    expect(() => checkStrictEvidence([...roots, { ...live, ...patch }])).toThrow(row.id);
  }
  delete live.expectedDrained;
  expect(() => checkStrictEvidence([...roots, live])).toThrow(row.id);
  reject(roots[0], copy => { copy.drainedMatched = true; });
  const generated = rows.find(check => check.id.startsWith('update-queue/generated/'));
  checkStrictEvidence([{ ...generated, wallMs: 0 }]);
  for (const wallMs of [-1, Infinity, null]) reject(generated, copy => { copy.wallMs = wallMs; });
});
