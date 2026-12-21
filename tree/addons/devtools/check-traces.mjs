import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayJsonSync, tlaTraceValue as tla, withScratch } from '../../../kit/host-replay.mjs';
import { modelVerdict, mutantVerdict, stateCounts } from '../../../src/checker/check-report.mjs';
import { checkModule } from '../../../src/checker/checker.mjs';

const moduleName = 'DevToolsHookTrace';
const config = readFileSync(new URL(`${moduleName}.trace.cfg`, import.meta.url), 'utf8');
const atom = tla;
function set(values) {
  assert.equal(new Set(values).size, values.length, 'duplicate hook set member');
  return `{${values.map(atom).join(', ')}}`;
}
const record = entries => `[${Object.entries(entries).map(([key, value]) => `${key} |-> ${value}`).join(', ')}]`;
const fields = entry => Object.fromEntries(Object.entries(entry).map(([key, value]) => [key, atom(value)]));

function check(rows, roots, scratch, mode, profile) {
  for (const { input, state, metadata, dispatch } of rows) {
    assert.ok(Number.isSafeInteger(state.count), 'invalid renderer count');
    assert.equal(state.roots.length, 2, 'expected exactly two root slots');
    // A production commit has a real capture observation even when its
    // projected values coincide with the neutral non-commit record.
    if (input.kind === 'commit') assert.ok(metadata, 'missing commit metadata');
    else assert.equal(metadata, null, 'metadata outside a commit');
    // Reserve the neutral records for the projection itself. In raw
    // observations a dispatch exists only when the backend was called.
    if (dispatch !== undefined) {
      assert.ok(['commit', 'post', 'unmount'].includes(dispatch?.kind), 'invalid backend dispatch');
    }
  }
  const word = rows.map(({ input, state, dispatch, metadata }) => record({
    dev: atom(mode === 'development'),
    priorityProfile: atom(profile === 'priorities'),
    metadata: record(fields(metadata ?? { priority: 0, forwarded: 0, didError: false, captured: false })),
    input: record(fields(input)),
    state: record({
      count: atom(state.count),
      attached: set(state.attached),
      unsupported: atom(state.unsupported),
      roots: `(1 :> ${set(state.roots[0])} @@ 2 :> ${set(state.roots[1])})`,
    }),
    dispatch: dispatch !== undefined ? record({ ...fields(dispatch), members: set(dispatch.members) }) : '[kind |-> "none", id |-> 0, item |-> "", members |-> {}]',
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

withScratch('react-tla-devtools-', scratch => {
  for (const name of ['DevToolsHook', moduleName]) {
    const file = `${name}.tla`;
    copyFileSync(new URL(file, import.meta.url), join(scratch, file));
  }
  let control;
  let priorities;
  for (const mode of ['development', 'production']) {
    for (const host of ['mutation', 'persistence']) {
      for (const profile of ['original', 'priorities']) {
        const rows = replayJsonSync(fileURLToPath(new URL('replay.mjs', import.meta.url)), [mode, host, profile]);
        const roots = [...new Set(rows.map(row => row.input.item).filter(Boolean))];
        const result = check(rows, roots, scratch, mode, profile);
        assert.ok(modelVerdict(result).pass, result.output);
        assert.deepEqual(stateCounts(result.output), { generated: rows.length + 1, distinct: rows.length + 1 });
        console.log(`PASS DevTools hook ${mode} ${host} ${profile}: ${rows.length} notifications`);
        if (mode === 'production' && host === 'mutation' && profile === 'original') {
          for (const [reason, change] of [
            [/invalid renderer count/, r => r[2].state.count = '2'],
            [/invalid renderer count/, r => r[2].state.count = [2]],
            [/invalid renderer count/, r => r[2].state.count = '1+1'],
            [/invalid backend dispatch/, r => r[2].dispatch = false],
            [/invalid backend dispatch/, r => r[2].dispatch = {kind: 'none', id: 0, item: '', members: []}],
            [/metadata outside a commit/, r => r[1].metadata = {priority: 0, forwarded: 0, didError: false, captured: false}],
            [/metadata outside a commit/, r => r[4].metadata = {priority: 0, forwarded: 0, didError: false, captured: true}],
            [/missing commit metadata/, r => delete r[2].metadata],
            [/duplicate hook set member/, r => r[1].state.attached.push(2)],
            [/duplicate hook set member/, r => r[2].state.roots[0].push('a')],
            [/duplicate hook set member/, r => r[3].dispatch.members.push('b')],
            [/expected exactly two root slots/, r => r[0].state.roots.push([])],
          ]) {
            const bad = structuredClone(rows);
            change(bad);
            assert.throws(() => check(bad, roots, scratch, mode, profile), reason);
          }
        }
        if (profile === 'priorities') priorities ??= { rows, roots };
        else control ??= { rows, roots };
      }
    }
  }

  // Stage changes to the actual callback before the hook sees the Fiber.
  // Naming Fibers in first-seen order would give the reversal a pristine word.
  const bundle = readFileSync(new URL(
    '../../../.react/source/build/node_modules/react-reconciler/cjs/react-reconciler.production.js',
    import.meta.url), 'utf8');
  const call = 'injectedHook.onCommitFiberUnmount(rendererID, deletedFiber);';
  assert.equal(bundle.split(call).length, 2);
  const staged = join(scratch, 'unmount.js');
  for (const [name, edit, reason] of [
    ['swapped parent and child', call.replace('deletedFiber',
      'deletedFiber.child || (deletedFiber.return.tag === 0 ? deletedFiber.return : deletedFiber)'),
      /AssertionError .*wrong unmounted Fiber order/],
    ['extra unknown Fiber', call + call.replace('deletedFiber', '{}'),
      /AssertionError .*unrecorded hook callback/],
  ]) {
    writeFileSync(staged, bundle.replace(call, edit));
    const run = spawnSync(process.execPath, [
      fileURLToPath(new URL('replay.mjs', import.meta.url)), 'production', 'mutation', 'original',
    ], { encoding: 'utf8', env: { ...process.env, RTLA_MUTATED_BUNDLE: staged } });
    assert.equal(run.status, 1, name);
    assert.match(run.stderr, reason, name);
    console.log('PASS reconciler control: ' + name + ' rejected');
  }

  // Corrupt the staged driver, preserving the observed word. These faults can
  // leave all reported roots and dispatches unchanged.
  for (const [name, module, find, replace] of [
    ['forged prior', 'DevToolsHook', "prior' = state\n",
      "prior' = IF e.kind = \"commit\" /\\ e.flag THEN [state EXCEPT !.roots[e.id] = @ \\cup {e.item}] ELSE state\n"],
    ['changed received token', 'DevToolsHook', "input' = e\n",
      "input' = IF e.kind = \"commit\" /\\ e.id = 1 THEN [e EXCEPT !.item = \"unobserved\"] ELSE e\n"],
    ['replay consumes budget', moduleName, 'UNCHANGED left', "left' = 1"],
    ['replay can stall', moduleName, "cursor' = cursor + 1", "cursor' \\in {cursor, cursor + 1}"],
  ]) {
    const file = join(scratch, module + '.tla');
    const source = readFileSync(file, 'utf8');
    assert.equal(source.split(find).length, 2, name);
    try {
      writeFileSync(file, source.replace(find, replace));
      const result = check(control.rows, control.roots, scratch, 'development', 'original');
      assert.ok(mutantVerdict(result, 'Replay', 'INVARIANT').pass, result.output);
      console.log('PASS trace control: ' + name + ' rejected by Replay');
    } finally {
      writeFileSync(file, source);
    }
  }

  for (const [name, mutate] of [
    ['reused unsupported fiber', rows => rows[10].input.item = 'fiber4'],
    ['misrouted supported post', rows => {
      rows[4].input.item = 'c';
      rows[4].dispatch.item = 'c';
    }],
  ]) {
    const rows = structuredClone(control.rows);
    mutate(rows);
    const result = check(rows, control.roots, scratch, 'development', 'original');
    assert.ok(mutantVerdict(result, 'CommitMetadata', 'INVARIANT').pass, result.output);
    console.log('PASS original trace control: ' + name + ' rejected');
  }

  const missingDispatch = structuredClone(control.rows);
  delete missingDispatch.find(row => row.dispatch).dispatch;
  const invalidInput = structuredClone(control.rows);
  invalidInput[0].input.id = 2;
  for (const [name, rows] of [['missing dispatch', missingDispatch], ['invalid input', invalidInput]]) {
    const result = check(rows, control.roots, scratch, 'development', 'original');
    assert.ok(mutantVerdict(result, 'Replay', 'INVARIANT').pass, result.output);
    console.log(`PASS trace control: ${name} rejected by Replay`);
  }

  for (const [name, mutate, invariant = 'CommitMetadata'] of [
    ['wrong priority', rows => Object.assign(rows[2].metadata, { priority: 3, forwarded: 3 })],
    ['wrong forwarded priority', rows => rows[2].metadata.forwarded = 3],
    ['missing capture', rows => rows[6].metadata.didError = false],
    ['stale capture', rows => rows[8].metadata.captured = true],
    ['missing post', rows => rows.splice(7, 1)],
    ['wrong renderer', rows => rows[2].input.id = 1, 'Replay'],
    ['stale root', rows => rows[2].state.roots[1].push('d'), 'Replay'],
  ]) {
    const rows = structuredClone(priorities.rows);
    mutate(rows);
    const result = check(rows, priorities.roots, scratch, 'development', 'priorities');
    assert.ok(mutantVerdict(result, invariant, 'INVARIANT').pass, result.output);
    console.log(`PASS trace control: ${name} rejected`);
  }
});
