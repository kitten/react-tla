import {spawnSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vitest';
import {withScratch} from '../../kit/host-replay.mjs';

// Keep the host and model intact and move only the acceptance predicate.
function earlierEndpoint(file, before, after, entry) {
  const url = new URL('../../tree/' + file + '.mjs', import.meta.url);
  const source = readFileSync(url, 'utf8');
  expect(source.split(before)).toHaveLength(2);
  const altered = source.replace(before, after)
    .replaceAll('import.meta.url', JSON.stringify(url.href))
    .replace(/from '(\.\.?\/[^']+)'/g, (_, path) => "from '" + new URL(path, url).href + "'");
  return withScratch('early-endpoint-', scratch => {
    const script = join(scratch, 'probe.mjs');
    writeFileSync(script, altered + '\n' + entry);
    return spawnSync(process.execPath, [script, 'release', 'development'], {
      encoding: 'utf8', env: {...process.env, NODE_ENV: 'development'},
    });
  });
}

const variant = "{source:'release', mode:'development', hostMode:'mutation'}";
test.each([
  ['l1/class-lifecycle', 'observeLifecycle'],
  ['l1/effect-event', 'observeEffectEvent'],
  ['l1/profiler', 'observeProfiler'],
  ['l1/act-queue', 'observeAct'],
  ['l3/fragment-refs', 'observeFragmentListeners'],
  ['l3/view-transition', 'observeViewTransition'],
])('%s requires the last replay action', (area, method) => {
  const run = earlierEndpoint(area + '/conformance', 'NeverAccepted == pos <', 'NeverAccepted == pos + 1 <',
    'await ' + method + '(' + variant + ');');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['l1/class-lifecycle', 'NeverAccepted == tested = "none"', 'observePure'],
  ['l4/use-id', 'NeverAccepted == prefix = "none"', 'observeUseId'],
  ['l4/use-id', 'NeverAccepted == phase # "update"', 'observeUseId'],
])('%s cannot witness %s at initialization', (area, predicate, method) => {
  const run = earlierEndpoint(area + '/conformance', predicate, 'NeverAccepted == ~(' + predicate.split(' == ')[1] + ')',
    'await ' + method + '(' + variant + ');');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace: unexpected replay phases');
}, 20000);

test.each([
  ['lifetime-replay', 'NeverAccepted == cursor <', 'NeverAccepted == cursor + 1 <',
    "await checkLifetimes({example:[{groups:[group('root', row('a'))],tokens:[1],duplicate:false,warned:false,dev:true}]});"],
  ['observe-history', 'NeverAccepted == ~(Len(Word) = End', 'NeverAccepted == step < End - 1 /\\ ~(Len(Word) = End', ''],
])('%s rejects a premature lifetime endpoint', (file, before, after, entry) => {
  const run = earlierEndpoint('l2/reconciler/' + file, before, after, entry);
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);

test.each([
  ['listener', 'cursor < 4', 'cursor < 3'],
  ['priority', 'cursor < 2', 'cursor < 1'],
  ['hydration-events', '~(cursor =', 'cursor # 1 /\\\\ ~(cursor ='],
  ['plugin', '~done', 'done'],
  ['dispatch', '~(Done', 'index # 1 /\\\\ ~(Done'],
])('DOM %s cannot stop at an earlier state', (area, before, after) => {
  const run = earlierEndpoint('l3/dom/events/' + area + '-conformance', 'NeverAccepted == ' + before,
    'NeverAccepted == ' + after, '');
  expect(run.status, run.stderr).toBe(1);
  expect(run.stderr).toContain('Incomplete acceptance trace:');
}, 20000);
