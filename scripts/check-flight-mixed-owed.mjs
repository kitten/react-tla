import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [reports, checker] = process.argv.slice(2);
assert(reports && checker, 'usage: check-flight-mixed-owed.mjs <new report dir> <native-everystate>');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const model = 'FlightMixedOwed.tla';
const source = readFileSync(new URL('../tree/l4/flight-wire/' + model, import.meta.url), 'utf8');
mkdirSync(reports);
const deadline = Date.now() + 160_000;

for (const [label, repeatable] of [['single-alt', 'FALSE'], ['repeat-alt', 'TRUE']]) {
  function run(name, spec, check, edit) {
    const cwd = resolve(reports, label + '-' + name);
    mkdirSync(cwd);
    let tla = source;
    if (edit) {
      assert.equal(source.split(edit).length, 2);
      tla = source.replace(edit, '');
    }
    writeFileSync(resolve(cwd, model), tla);
    writeFileSync(resolve(cwd, 'check.cfg'),
      `CONSTANT Repeatable = ${repeatable}\nCHECK_DEADLOCK FALSE\nSPECIFICATION ${spec}\n${check}\n`);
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
  run('no-attachment-service', 'Spec', 'PROPERTY EventuallyInitialized', ' /\\ WF_vars(Attach)');
  run('no-dispatch-service', 'Spec', 'PROPERTY EventuallyInitialized', ' /\\ WF_vars(Dispatch)');
  for (const witness of ['NoReadyUninitialized', 'NoInitializedBeforeFinish', 'NoEarlyListener', 'NoReservedSurplus', 'NoFastSurplus']) {
    run(witness, 'SafetySpec', 'INVARIANT ' + witness);
  }
}
