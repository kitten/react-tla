import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from 'vitest';
import { check } from '../../../src/models/engine/model-check.mjs';
import { moduleIndex } from '../../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../../tree', import.meta.url));
const modules = moduleIndex(tree);

function loadModule(name) {
  const dirs = modules.get(name);
  if (dirs) {
    expect(dirs).toHaveLength(1);
    return readFileSync(resolve(tree, dirs[0], name + '.tla'), 'utf8');
  }
}

export async function replay(model, bounds, steps, accepted, definitions = '') {
  const actions = steps.map((step, i) => String.raw`  \/ /\ cursor = ${i} /\ (${step})`).join('\n');
  const result = await check({
    source: String.raw`---- MODULE RegistrationTrace ----
EXTENDS ${model}
VARIABLE cursor
${definitions}
TraceInit == Init /\ cursor = 0
AtCursor ==
${actions}
Advance == AtCursor /\ cursor' = cursor + 1
Unfinished == cursor < ${steps.length}
====`,
    config: `INIT TraceInit\nNEXT Advance\nINVARIANT Unfinished\nCHECK_DEADLOCK FALSE\n${bounds}`,
    loadModule,
  });
  expect(result.status, result.failure?.message).toBe(accepted ? 'invariant-violation' : 'success');
  if (accepted) {
    expect(result.violation.name).toBe('Unfinished');
    expect(result.violation.trace.at(-1).state.cursor).toBe(steps.length);
  } else {
    // The same prefix reaches the final action. The last observed action
    // is the only disabled step.
    expect(result.distinctStates).toBe(steps.length);
  }
}
