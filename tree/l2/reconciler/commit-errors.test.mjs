import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { observeJson, tlaHostTuple as tla, withScratch } from '../../../kit/host-replay.mjs';
import { stateCounts } from '../../../src/checker/check-report.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';
import { moduleIndex, moduleLibraries } from '../../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../', import.meta.url));
const node = fileURLToPath(new URL('.', import.meta.url));
const libraries = [node, ...moduleLibraries(tree, moduleIndex(tree), join(node, 'CommitErrors.tla'))];

function fixtures(slots) {
  const inputs = [];
  for (const route of ['inner', 'outer', 'root', 'lost']) {
    const live = route === 'inner' || route === 'root';
    inputs.push(['unmount', route, 0, false], ['detach', route, 1, false], ['null-detach', route, 1, false]);
    if (live) inputs.push(['update', route, 0, false]);
    for (const kind of ['layout', 'passive']) {
      for (const i of slots) {
        inputs.push([kind + '-clean', route, i, false]);
        if (live) for (const mount of [true, false]) inputs.push([kind + '-setup', route, i, mount]);
      }
    }
  }
  return inputs;
}

function replay(inputs, traces, slots) {
  expect(traces).toHaveLength(inputs.length);
  return withScratch('commit-errors-', dir => {
    const rows = inputs.map((input, i) => 'input = ' + tla(input) + ' -> ' + tla(traces[i]));
    writeFileSync(join(dir, 'Replay.tla'), [
      '---- MODULE Replay ----',
      'EXTENDS CommitErrors',
      'Observed == CASE ' + rows.join('\n  [] '),
      '\\* @ref LLP 0477#b3',
      'Matches == step = "done" => trace = Observed',
      '====',
    ].join('\n'));
    writeFileSync(join(dir, 'Replay.cfg'), [
      'CONSTANT FaultSlots = {' + slots.join(', ') + '}',
      'SPECIFICATION FairSpec', 'CHECK_DEADLOCK TRUE', 'INVARIANT Matches', 'PROPERTY Completes', '',
    ].join('\n'));
    return checkModule('Replay.tla', 'Replay.cfg', dir, 1, libraries);
  });
}

const capture = (inputs, source, mode) => observeJson(join(node, 'observe-commit-errors.mjs'),
  [source, mode, JSON.stringify(inputs)], mode);

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test('commit errors agree with ' + source + ' ' + mode, async () => {
      for (const slots of [[2], [1, 3]]) {
        const inputs = fixtures(slots);
        const traces = await capture(inputs, source, mode);
        const result = replay(inputs, traces, slots);
        expect(result.status, result.output.slice(-3000)).toBe(0);
        const { generated, distinct } = stateCounts(result.output);
        expect(generated - distinct).toBe(inputs.length);
      }
    }, 15000);
  }
}

test.each(['development', 'production'])('pin recovers default work on SyncLane in %s', async mode => {
  const inputs = [
    ['update', 'inner', 0, false], ['unmount', 'outer', 0, false],
    ['detach', 'lost', 1, false], ['null-detach', 'inner', 1, false],
    ['layout-setup', 'inner', 2, false], ['passive-setup', 'root', 2, true],
    ['layout-clean', 'outer', 2, false], ['passive-clean', 'inner', 2, false],
  ];
  const observed = await observeJson(join(node, 'observe-commit-errors.mjs'),
    ['main', mode, JSON.stringify(inputs), 'lanes'], mode);
  expect(observed).toEqual(await capture(inputs, 'main', mode));
});

test('replay rejects lost cleanup, duplicate destroy, wrong handler and stale remount', async () => {
  const inputs = fixtures([2]);
  const traces = await capture(inputs, 'release', 'production');
  for (const [site, route, edit] of [
    ['layout-setup', 'inner', rows => rows.filter(([op, , gen]) => op !== 'layout-clean' || gen !== 2)],
    ['passive-clean', 'inner', rows => rows.flatMap(row =>
      row[0] === 'passive-clean' && row[1] === 2 && row[2] === 1 ? [row, row] : [row])],
    ['detach', 'outer', rows => rows.map(row => row[0] === 'catch' ? ['catch', 1, 0] : row)],
    ['update', 'root', rows => [...rows.slice(0, -1), ['primary', 7, 2]]],
  ]) {
    const index = inputs.findIndex(([op, path]) => op === site && path === route);
    const changed = traces.with(index, edit(traces[index]));
    expect(changed).not.toEqual(traces);
    const result = replay(inputs, changed, [2]);
    expect(result.status).toBe(12);
    expect(result.output).toContain('Invariant Matches is violated');
  }
}, 15000);
