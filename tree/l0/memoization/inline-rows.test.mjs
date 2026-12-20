import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {tlaTraceValue} from '../../../kit/host-replay.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const moduleText = readFileSync(new URL('../../../public/contracts/MemoContract.tla', import.meta.url), 'utf8');

function replay(frames) {
  return check({
    source: `---- MODULE RowTrace ----
EXTENDS Naturals
M == INSTANCE MemoContract
Frames == ${tlaTraceValue(frames)}
Expected(step, row) == [callback |-> 4 * step + 2 * row, object |-> 4 * step + 2 * row + 1]
VARIABLE step
Init == step = 0
Next == step < 2 /\\ step' = step + 1
Matches == \\A row \\in 0..1 :
  LET current == Frames[step+1][row+1]
  IN IF step = 0 THEN current.rendered /\\ current.observed = Expected(0, row)
     ELSE M!Props(Frames[step][row+1].observed, Expected(step, row), 0, 0,
                  FALSE, current.rendered, current.observed)
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT Matches\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'MemoContract' ? moduleText : undefined,
  });
}

test.each(['main', 'release'])('memo publishes each row with both inline identities on %s', async source => {
  const script = fileURLToPath(new URL('inline-rows.mjs', import.meta.url));
  const frames = JSON.parse(execFileSync(process.execPath, [script, source], {
    env: {...process.env, NODE_ENV: 'production'}, encoding: 'utf8',
  }));
  expect(frames.map(frame => frame.length)).toEqual([2, 2, 2]);
  const tokens = frames.flat().flatMap(({observed}) => [observed.callback, observed.object]);
  expect(new Set(tokens).size).toBe(12);
  const control = await replay(frames);
  expect(control.status, control.failure?.message).toBe('success');
  for (const field of ['callback', 'object']) {
    const other = field === 'callback' ? 'object' : 'callback';
    for (const wrong of [frames[0][1].observed[field], frames[1][1].observed[other]]) {
      const fault = structuredClone(frames);
      fault[1][1].observed[field] = wrong;
      expect(await replay(fault)).toMatchObject({status: 'invariant-violation', violation: {name: 'Matches'}});
    }
  }
});
