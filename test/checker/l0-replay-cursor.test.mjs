import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';

// Run an altered copy against the original driver's TLA inputs and React host.
function runAltered(file, before, after, entry = '') {
  const url = new URL('../../tree/l0/' + file + '.mjs', import.meta.url);
  const source = readFileSync(url, 'utf8');
  expect(source.split(before)).toHaveLength(2);
  const altered = source.replace(before, after)
    .replaceAll('import.meta.url', JSON.stringify(url.href))
    .replace(/from '(\.\.?\/[^']+)'/g, (_, path) => "from '" + new URL(path, url).href + "'");
  return withScratch('early-replay-', scratch => {
    const script = join(scratch, 'probe.mjs');
    writeFileSync(script, altered + '\n' + entry);
    return spawnSync(process.execPath, [script, 'release', 'production'], {
      encoding: 'utf8', env: { ...process.env, NODE_ENV: 'production' },
    });
  });
}

const host = "{source:'release', mode:'production', hostMode:'mutation'}";
test.each([
  ['class-queue/conformance', 'NeverAccepted == pos <', 'NeverAccepted == pos + 1 <', 'await observeQueue(' + host + ');'],
  ['compiler-cache/conformance', 'NeverAccepted == pos <', 'NeverAccepted == pos + 1 <', 'await observeCompilerCache(' + host + ');'],
  ['external-store/observe-publication', 'NeverAccepted == cursor <', 'NeverAccepted == cursor + 1 <'],
  ['suspense/observe-attempts', '~(cursor = 13', 'cursor # 12 /\\ ~(cursor = 13'],
])('%s rejects a premature acceptance witness', (file, before, after, entry) => {
  const run = runAltered(file, before, after, entry);
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['hook-dispatch/hook-observations', 'cursor < Len(Word)', 'cursor + 1 < Len(Word)'],
  ['external-store/attempts', "cursor' = cursor + 1", "cursor' = cursor + (IF cursor = 1 THEN 2 ELSE 1)"],
])('%s must check every row of a successful scan', (file, before, after) => {
  const run = runAltered(file, before, after);
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Incomplete observation scan');
}, 20000);

test('strict window cannot finish before checking its pending store update', () => {
  const entry = `
    const mount = [true, true, 'mount', 7, [], [], [['render', 7], ['render', 7], ['publish', 7]], ['store', 'seen', 8]];
    const update = [true, true, 'update', 8, [], [], [['render', 8], ['render', 8], ['publish', 8]]];
    checkWindowOffers([mount, update]);`;
  const run = runAltered('strict-mode/conformance', '/\\\\ cursor <= Len(Word)', '/\\\\ cursor < Len(Word)', entry);
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Accepted is violated');
});

test.each([
  ['fragment', 'observeFragment', 'stable', 'transparent'],
  ['memoization', 'observeMemoization', 'empty', 'same'],
])('%s checks which case produced an otherwise identical result', (area, observer, expected, substitute) => {
  const run = runAltered(area + '/conformance', 'Probe(${JSON.stringify(name)})',
    'Probe(${JSON.stringify(name === "' + expected + '" ? "' + substitute + '" : name)})',
    'await ' + observer + '(' + host + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Invalid one-step replay for ' + expected);
});

test.each([
  ['children-traversal', 'observeChildren', 'selected'],
  ['children-traversal', 'observeChildren', 'chosen'],
  ['element-record', 'observeElementRecord', 'observed'],
])('%s %s cannot accept before selecting a case via %s', (area, observer, field) => {
  const run = runAltered(area + '/conformance', 'NeverAccepted == ' + field + ' = "none"',
    'NeverAccepted == ' + field + ' # "none"', 'await ' + observer + '(' + host + ');');
  expect(run.status).toBe(1);
  expect(run.stderr).toContain('Invalid one-step replay');
});

test.each(['main', 'release'])('class queue preserves an enclosing %s commit probe', source => {
  const run = runAltered('class-queue/conformance', 'lanes.length = 0;',
    "if (globalThis.failMount) throw new Error('mount probe'); lanes.length = 0;", `
      const variant = {...${host}, source: '${source}'};
      const enclosing = () => {};
      globalThis.__rtlaProbe = enclosing;
      globalThis.failMount = true;
      await assert.rejects(observeQueue(variant), /mount probe/);
      assert.equal(globalThis.__rtlaProbe, enclosing);
      globalThis.failMount = false;
      await observeQueue(variant);
      assert.equal(globalThis.__rtlaProbe, enclosing);
      delete globalThis.__rtlaProbe;
      globalThis.failMount = true;
      await assert.rejects(observeQueue(variant), /mount probe/);
      assert.equal(Object.hasOwn(globalThis, '__rtlaProbe'), false);
    `);
  expect(run.status, run.stderr).toBe(0);
}, 20000);
