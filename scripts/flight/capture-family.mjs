import { requireFlightRunner } from './worker.mjs';
// LLP 0192 B1. Keep baseline safety, temporal service, and mutants separate.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import mutants from '../../tree/l4/flight-wire/capture-family.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out, checker] = process.argv.slice(2);
assert(out && checker, 'usage: pnpm flight capture-family -- <new-report-dir> <native-everystate>');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
const name = 'FlightCaptureFamily';
const folder = new URL('../../tree/l4/flight-wire/', import.meta.url);
const read = file => readFileSync(new URL(file, folder), 'utf8');
const model = read(name + '.tla');
const primary = name + '.cfg', alternate = name + '.alt.cfg';
const reports = resolve(out);
mkdirSync(reports);

function run(label, cfg, source, property) {
  const dir = join(reports, label);
  mkdirSync(dir);
  writeFileSync(join(dir, name + '.tla'), source);
  writeFileSync(join(dir, name + '.cfg'), cfg);
  const result = spawnSync(bin, ['-workers', '4', '-coverage', '1', name + '.tla'],
    { cwd: dir, encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  const status = property ? property === 'Service' ? 13 : 12 : 0;
  assert.equal(result.status, status, log);
  if (property) {
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property) ' + property + ' (is|was) violated', 'm'));
    console.log(label + ' detected ' + property);
  } else {
    assert.match(log, /Model checking completed\. No error has been found/);
    for (const action of ['Settle','RootBatch','Ping','RetryBatch','Pipe','Flush','Close',
      'Dispatch','End','DemandRoot','ReadRoot','Demand','Serve']) {
      assert.match(log, new RegExp('^<' + action + ' .*: [1-9]\\d*:', 'm'));
    }
    const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
    assert(summary, dir);
    console.log(label + ' ' + summary[0]);
  }
}

run('safety', read(primary), model);
run('service', read(alternate), model);
for (const { name: label, config = primary, find, replace, property } of mutants) {
  assert.equal(model.split(find).length, 2, label);
  run(label, read(config).replace(/^INVARIANTS .+$/m, 'INVARIANT ' + property),
    model.replace(find, () => replace), property);
}
