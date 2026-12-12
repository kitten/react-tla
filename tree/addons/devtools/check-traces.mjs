import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModule } from '../../../scripts/checker.mjs';

const moduleName = 'DevToolsHookTrace';
const config = readFileSync(new URL(`${moduleName}.trace.cfg`, import.meta.url), 'utf8');
const scratch = mkdtempSync(join(tmpdir(), 'react-tla-devtools-'));
const atom = value => typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);
const set = values => `{${values.map(atom).join(', ')}}`;
const record = entries => `[${Object.entries(entries).map(([key, value]) => `${key} |-> ${value}`).join(', ')}]`;
const fields = entry => Object.fromEntries(Object.entries(entry).map(([key, value]) => [key, atom(value)]));

function check(rows, roots) {
  const word = rows.map(({ input, state, dispatch }) => record({
    input: record(fields(input)),
    state: record({
      count: state.count,
      attached: set(state.attached),
      unsupported: atom(state.unsupported),
      roots: `(1 :> ${set(state.roots[0])} @@ 2 :> ${set(state.roots[1])})`,
    }),
    dispatch: dispatch ? record({ ...fields(dispatch), members: set(dispatch.members) }) : 'NoDispatch',
  }));
  writeFileSync(join(scratch, 'HookReplay.tla'), [
    '---- MODULE HookReplay ----',
    `EXTENDS ${moduleName}, TLC`,
    `Witness == <<${word.join(',\n')}>>`,
    '====',
  ].join('\n'));
  writeFileSync(join(scratch, 'HookReplay.cfg'), config.replace('Roots = {}', `Roots = ${set(roots)}`));
  return checkModule('HookReplay.tla', 'HookReplay.cfg', scratch);
}

try {
  for (const name of ['DevToolsHook', moduleName]) {
    const file = `${name}.tla`;
    copyFileSync(new URL(file, import.meta.url), join(scratch, file));
  }
  let control;
  for (const mode of ['development', 'production']) {
    for (const host of ['mutation', 'persistence']) {
      const rows = JSON.parse(execFileSync(process.execPath, [
        fileURLToPath(new URL('replay.mjs', import.meta.url)), mode, host,
      ], { encoding: 'utf8' }));
      const roots = [...new Set(rows.map(row => row.input.item).filter(Boolean))];
      const result = check(rows, roots);
      assert.equal(result.status, 0, result.output);
      console.log(`PASS DevTools hook ${mode} ${host}: ${rows.length} notifications`);
      control ??= { rows, roots };
    }
  }

  const missingDispatch = structuredClone(control.rows);
  delete missingDispatch.find(row => row.dispatch).dispatch;
  const invalidInput = structuredClone(control.rows);
  invalidInput[0].input.id = 2;
  for (const [name, rows] of [['missing dispatch', missingDispatch], ['invalid input', invalidInput]]) {
    const result = check(rows, control.roots);
    assert.equal(result.status, 12, result.output);
    assert.match(result.output, /Invariant Replay is violated/);
    console.log(`PASS trace control: ${name} rejected by Replay`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
