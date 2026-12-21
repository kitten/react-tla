import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from 'vitest';
import { failedTarget, proofControls } from '../../scripts/check/acceptance/flight-proof-controls.mjs';
import { checkBackend, proofEnvironment, z3Command } from '../../scripts/check/acceptance/proof-backend.mjs';
import { withScratch } from '../../kit/host-replay.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = 'scripts/check/acceptance/flight-proofs.mjs';
const wire = 'tree/l4/flight-wire';

test('a different theorem or imported definition cannot inherit the same proof count', () => {
  withScratch('proof-inventory-', dir => {
    const cli = join(dir, script);
    mkdirSync(dirname(cli), { recursive: true });
    copyFileSync(join(root, script), cli);
    for (const helper of ['proof-backend.mjs', 'flight-proof-controls.mjs'])
      copyFileSync(join(root, dirname(script), helper), join(dirname(cli), helper));
    mkdirSync(join(dir, wire), { recursive: true });
    for (const name of readdirSync(join(root, wire)).filter(name => name.endsWith('.tla')))
      copyFileSync(join(root, wire, name), join(dir, wire, name));
    const reject = (name, change) => {
      const path = join(dir, wire, name);
      const source = readFileSync(path, 'utf8');
      const changed = change(source);
      expect(changed).not.toBe(source);
      writeFileSync(path, changed);
      const result = spawnSync(process.execPath, [cli], { cwd: dir, encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Review changed Flight proof statements');
      writeFileSync(path, source);
    };
    reject('FlightEmptyItemProof.tla', source => {
      const binary = source.slice(source.indexOf('THEOREM BinaryAppend'), source.indexOf('THEOREM CloseAppend'));
      return source.replace(/THEOREM CloseAppend[\s\S]*?(?=THEOREM LaterClose)/,
        binary.replace('BinaryAppend', 'CloseAppend'));
    });
    reject('FlightEmptyItemCore.tla', source => source.replace('Rw("close", s)', 'Rw("item", s)'));

    const data = 'scripts/data/flight-proof-controls.json';
    const registry = JSON.parse(readFileSync(join(root, data), 'utf8'));
    const {edits} = registry['FlightEmptyItemProof.tla'];
    edits[0] = {...edits[1], name: edits[0].name};
    mkdirSync(dirname(join(dir, data)), {recursive: true});
    writeFileSync(join(dir, data), JSON.stringify(registry));
    const result = spawnSync(process.execPath, [cli, '--controls'], {cwd: dir, encoding: 'utf8'});
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Review changed Flight proof controls');
  });
});

test('the external prover forwards only an unambiguous answer from a successful solver', () => {
  withScratch('proof-solver-', dir => {
    const run = command => {
      writeFileSync(join(dir, 'z3'), '#!/bin/sh\n' + command + '\n', {mode: 0o755});
      return spawnSync('/bin/sh', ['-c', 'file=input; ' + z3Command + ' >result'], {
        cwd: dir, env: proofEnvironment({PATH: dir}), encoding: 'utf8',
      });
    };
    for (const answer of ['sat', 'unsat']) {
      expect(run('echo ' + answer).status).toBe(0);
      expect(readFileSync(join(dir, 'result'), 'utf8')).toBe(answer + '\n');
    }
    const repeat = answer => {
      expect(run(`if [ "$1" = -in ]; then ${answer}; else echo unknown; fi`).status).toBe(0);
      expect(readFileSync(join(dir, 'result'), 'utf8')).toBe('unknown\n');
    };
    const budget = 'printf \'unknown\\n(:reason-unknown "canceled")\\n(:rlimit-count 1000000)\\n\'';
    repeat(budget);
    repeat(budget.replace('1000000', '1000001\\n :time 0.11'));
    expect(() => checkBackend(dir)).not.toThrow();
    for (const answer of ['echo timeout', 'echo unknown', 'echo sat', 'echo unsat', budget + '; echo error >&2',
      budget.replace('1000000', '1000000\\n :rlimit-count 0.0'), budget.replace('1000000', '1000000.0'),
      budget.replace('1000000', '1000000\\n :time ..'), budget.replace('1000000', '1000000\\n :rlimit-count 5'),
      budget.replace('1000000', '999999'), budget.replace('canceled', 'timeout')]) {
      repeat(answer);
      expect(() => checkBackend(dir)).toThrow(/resource limit in solver-reason\./);
      if (answer === 'echo timeout') expect(() => checkBackend(dir)).toThrow(/timeout/);
      for (const file of readdirSync(dir).filter(name => name.startsWith('solver-reason.'))) unlinkSync(join(dir, file));
    }
    for (const command of ['echo timeout', 'exit 1', 'echo unsat; exit 1', 'echo unsatisfactory', 'echo sat; echo unsat',
      'echo unsat; echo error >&2', 'echo unknown; echo unsat', "printf 'un\\000sat'", 'echo unsat; echo']) {
      expect(run(command).status).toBe(1);
      expect(readFileSync(join(dir, 'result'), 'utf8')).toBe('');
      expect(run('echo unsat').status).toBe(0);
      expect(() => checkBackend(dir)).toThrow(/solver failed/);
      unlinkSync(join(dir, 'solver-failed'));
    }
  });
});

test('a native TLAPS library cannot supply an extra axiom to the pinned proof manager', () => {
  withScratch('proof-library-', cwd => {
    const bin = join(cwd, 'bin');
    const lib = join(cwd, 'lib/tlapm/stdlib');
    mkdirSync(bin);
    mkdirSync(lib, {recursive: true});
    for (const name of ['tlapm', 'z3']) writeFileSync(join(bin, name), '#!/bin/sh\nexit 1\n', {mode: 0o755});
    writeFileSync(join(lib, 'TLAPS.tla'), '---- MODULE TLAPS ----\nAXIOM Bad == FALSE\n====\n');
    writeFileSync(join(cwd, 'Trial.tla'), '---- MODULE Trial ----\nEXTENDS TLAPS\nTHEOREM Test == FALSE BY Bad\n====\n');
    const env = proofEnvironment({PATH: bin, TLAPM_CACHE_DIR: join(cwd, 'shared'), TLAPM_FLATTEN: 'no'});
    expect(env).toEqual({PATH: '/bin', REACT_TLA_Z3: join(bin, 'z3')});
    const result = spawnSync(process.execPath, [join(root, 'node_modules/tla-ts/dist/cli.js'),
      'tlapm', '--strict', '--nofp', '--summary', 'Trial.tla'], {cwd, env, encoding: 'utf8'});
    expect(result.status).toBe(3);
    expect(result.stderr).toContain('Operator "Bad" not found');
  });
});

test('all Flight control edits still stage once and only a final target failure qualifies', () => {
  const folder = join(root, wire);
  const sources = readdirSync(folder).filter(file => file.endsWith('.tla'))
    .map(file => [file, readFileSync(join(folder, file), 'utf8').replaceAll('\r\n', '\n')]);
  const modules = sources.map(([file]) => file.slice(0, -4))
    .filter(name => name.endsWith('Proof') || name === 'FlightSurplusClientLaws');
  const controls = proofControls(sources, modules);
  expect(controls).toHaveLength(199);
  const control = controls.find(edit => edit.name === 'empty-close-is-item');
  expect(control.staged.get('FlightEmptyItemCore.tla')).toContain('Append(w, ItemRow(s, FALSE))');
  const stderr = 'File "./FlightEmptyItemProof.tla", line 13, characters 1-2:\n[ERROR]: Could not prove or check:';
  expect(failedTarget({code: 10, stderr}, control)).toBe(true);
  for (const error of [
    {code: 0, stderr}, {code: 11, stderr}, {code: 10, signal: 'SIGTERM', stderr},
    {code: 10, stderr: stderr.replace('13', '8')},
    {code: 10, stderr: stderr.replace('Proof', 'Core')},
    {code: 10, stderr: '@!!status:failed\n@!!status:proved'},
  ]) expect(failedTarget(error, control)).toBe(false);
});
