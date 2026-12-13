import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/mixed-owed.mutants.mjs';

requireFlightRunner(import.meta.url);

const [reports, checker] = process.argv.slice(2);
assert(reports && checker, 'usage: pnpm flight mixed-owed -- <new report dir> <native-everystate> [main|alt]');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const model = 'FlightMixedOwed.tla';
const source = readFileSync(new URL('../../tree/l4/flight-wire/' + model, import.meta.url), 'utf8');
mkdirSync(reports);
const deadline = Date.now() + 160_000;

const filter = process.argv[4];
assert(!filter || ['main', 'alt'].includes(filter));
const cases = [['single-alt', 'FALSE', 'FALSE'], ['repeat-alt', 'TRUE', 'FALSE'],
  ['single-main', 'FALSE', 'TRUE'], ['repeat-main', 'TRUE', 'TRUE']];
for (const [label, repeatable, main] of cases.filter(([label]) =>
  !filter || label.endsWith('-' + filter))) {
  function run(name, spec, check, edit) {
    const cwd = resolve(reports, label + '-' + name);
    mkdirSync(cwd);
    let tla = source;
    if (edit) {
      assert.equal(source.split(edit.find).length, 2);
      tla = source.replace(edit.find, edit.replace);
    }
    writeFileSync(resolve(cwd, model), tla);
    writeFileSync(resolve(cwd, 'check.cfg'),
      `CONSTANT Main = ${main}\nCONSTANT Repeatable = ${repeatable}\nCHECK_DEADLOCK FALSE\nSPECIFICATION ${spec}\n${check}\n`);
    assert(deadline > Date.now(), 'checker batch timed out');
    const result = spawnSync(bin, ['-workers', '4', '-config', 'check.cfg', model],
      { cwd, encoding: 'utf8', timeout: deadline - Date.now(), killSignal: 'SIGKILL' });
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    writeFileSync(resolve(cwd, 'check.log'), log);
    if (name === 'safety' || name === 'fair') {
      assert.equal(result.status, 0, cwd);
      const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
      assert(summary && log.includes('Model checking completed. No error has been found'), cwd);
      console.log(label, name, summary[0]);
    } else {
      assert([12, 13].includes(result.status), cwd);
      assert.match(log, new RegExp(check.split(' ')[1] + ' (?:is|was) violated'), cwd);
      console.log(label, name, 'detected');
    }
  }

  run('safety', 'SafetySpec', 'INVARIANT OwedSafety');
  run('fair', 'Spec', 'PROPERTY EventuallyInitialized');
  for (const entry of mutants.filter(({ name }) => name.startsWith('mixed-owed-' + label + '-'))) {
    const safety = entry.property === 'OwedSafety';
    run(entry.name, safety ? 'SafetySpec' : 'Spec',
      (safety ? 'INVARIANT ' : 'PROPERTY ') + entry.property, entry);
  }
  for (const witness of ['NoReadyUninitialized', 'NoInitializedBeforeFinish', 'NoEarlyListener', 'NoReservedSurplus', 'NoFastSurplus',
    ...(label === 'repeat-main' ? ['NoSharedSurplus'] : [])]) {
    run(witness, 'SafetySpec', 'INVARIANT ' + witness);
  }
}
