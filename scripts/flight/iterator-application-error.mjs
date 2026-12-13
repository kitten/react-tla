import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import mutants from '../../tree/l4/flight-wire/iterator-application-error.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out, executable] = process.argv.slice(2);
assert(out && executable,
  'usage: pnpm flight iterator-application-error -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const directory = new URL('../../tree/l4/flight-wire/', import.meta.url);
const file = 'FlightIteratorApplicationError.tla';
const configs = ['FlightIteratorApplicationError.cfg', 'FlightIteratorApplicationError.alt.cfg'];
const read = name => readFileSync(new URL(name, directory), 'utf8');
const source = read(file);
mkdirSync(out);

function check(label, model, config, status, violation) {
  const cwd = resolve(out, label);
  mkdirSync(cwd);
  writeFileSync(join(cwd, file), model);
  writeFileSync(join(cwd, 'check.cfg'), config);
  const run = spawnSync(bin, ['-workers', '1', '-config', 'check.cfg', file],
    { cwd, encoding: 'utf8', timeout: 30_000 });
  const log = (run.stdout ?? '') + (run.stderr ?? '');
  writeFileSync(join(cwd, 'check.log'), log);
  assert.ifError(run.error);
  assert.match(log, /everystate 0\.4\.7\b/);
  assert.equal(run.status, status, cwd);
  if (violation) {
    assert.match(log, new RegExp('^Error: (Invariant|Action property|Temporal property) ' + violation + ' (is|was) violated', 'm'));
    console.log(label + ' violated ' + violation);
  } else {
    assert.match(log, /Checking temporal properties for the complete state space/);
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(label + ' ' + log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

check('iterator-error', source, read(configs[0]), 0);
check('iterator-unreserved-error', source, read(configs[1]), 0);
for (const { name, config, find, replace, property } of mutants) {
  assert.equal(source.split(find).length, 2, name);
  const temporal = ['SilentEnd', 'Complete'].includes(property);
  const isolated = read(config).replace(/^(INVARIANTS|PROPERTIES) .*\n/gm, '')
    + (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n';
  check(name, source.replace(find, () => replace), isolated, temporal ? 13 : 12, property);
}
