import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { moduleIndex, read } from '../../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../../tree', import.meta.url));
const modules = moduleIndex(tree);
const capture = fileURLToPath(new URL('./capture.mjs', import.meta.url));

// @ref LLP 0467#b1
function project({ depth, boundary, site, input, events }) {
  const [mount, hide, update, reveal] = events.filter(([kind]) => kind === 'host');
  const sends = events.filter(([kind]) => kind === 'send');
  const [initial, body] = events.filter(([kind]) => kind === 'body');
  const setup = [['setup', 'layout', 1], ['setup', 'passive', 1], ['drain']];
  const cleanup = phase => [['cleanup', phase, 1],
    ...(phase === site ? input.map(action => ['send', site, 1, action]) : [])];
  expect(events).toEqual([
    ['body', 1, 4], ['host', 1, 4, true], ...setup,
    ...cleanup('layout'), ['host', 1, 4, false], ...cleanup('passive'),
    ['body', 1, body[2]], ['host', 1, body[2], false], ['drain'],
    ['host', 1, reveal[2], true], ...setup,
  ]);
  const frame = ([, owner, value]) => ({ owner, value });
  return {
    depth, boundary, site, input,
    shown: [mount, hide, update, reveal].map(row => row[3]),
    before: frame(initial), entry: frame(body), publication: frame(reveal),
    actions: sends.map(row => row[3]), receiver: sends[0][2],
  };
}

async function observe(word, accepted) {
  const { depth, boundary, site, input, shown, before, entry, publication, actions, receiver } = word;
  const result = await check({
    source: String.raw`---- MODULE ObservedHide ----
EXTENDS HiddenBatchComposition
Start == Init /\ h.boundary = ${boundary} /\ h.site = ${tla(site)} /\ h.input = ${tla(input)}
Observed == /\ h.pc = "done"
            /\ h.receipt.callback.owner = ${receiver}
            /\ h.receipt.actions = ${tla(actions)}
            /\ h.entries = <<${tla(entry)}>>
            /\ h.publications = <<${tla(before)}, ${tla(publication)}>>
            /\ h.shown = ${tla(shown[3])}
HiddenStep == Next /\ (h.pc = "visible" => h.shown = ${tla(shown[0])})
                   /\ (h'.pc = "disconnect" => h'.shown = ${tla(shown[1])})
                   /\ (h'.pc = "reveal" => h'.shown = ${tla(shown[2])})
Absent == ~Observed
====`,
    config: `INIT Start\nNEXT HiddenStep\nCONSTANT Depth = ${depth}\nINVARIANTS RetainedBatch Absent\nCHECK_DEADLOCK FALSE`,
    loadModule(name) {
      const paths = modules.get(name);
      if (!paths) return;
      expect(paths).toHaveLength(1);
      return read(join(tree, paths[0], name + '.tla'));
    },
  });
  expect(result.status, result.failure?.message).toBe(accepted ? 'invariant-violation' : 'success');
  expect(result.distinctStates).toBe(5);
  if (accepted) expect(result.violation.name).toBe('Absent');
}

for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(source + ' %s retains a cleanup batch through hidden work', async mode => {
    const traces = JSON.parse(execFileSync(process.execPath, [capture, source], {
      env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8',
    }));
    const cases = traces.map(project);
    expect(new Set(cases.map(({depth, boundary, site, input}) => [depth, boundary, site, ...input].join()))).toHaveLength(16);
    for (const word of cases) await observe(word, true);
    const pair = cases.find(word => word.depth === 3 && word.site === 'passive');
    await observe({ ...pair, actions: [...pair.actions].reverse() }, false);
    await observe({ ...pair, receiver: 2 }, false);
    await observe({ ...pair, publication: pair.before }, false);
  });
}
