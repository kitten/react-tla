// LLP 0192 B1. Keep baseline safety, temporal service, and mutants separate.
import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runEverystate, checkedLog, drained, stageProfile, checkVersion } from '../../../../src/checker/check-report.mjs';

import mutants from '../../../../tree/l4/flight-wire/capture-family.mutants.mjs';

const [out, checker] = process.argv.slice(2);
assert(out && checker, 'usage: pnpm flight capture-family -- <new-report-dir> <native-everystate>');
const bin = resolve(checker);
checkVersion(bin, { timeout: 3000 });
const name = 'FlightCaptureFamily';
const folder = new URL('../../../../tree/l4/flight-wire/', import.meta.url);
const read = file => readFileSync(new URL(file, folder), 'utf8');
const model = read(name + '.tla');
const primary = name + '.cfg', alternate = name + '.alt.cfg';
const reports = resolve(out);
mkdirSync(reports);

function run(label, cfg, source, property) {
  const dir = join(reports, label);
  stageProfile(dir, name, source, cfg);
  const result = runEverystate(bin, name + '.tla', {
    workers: 4, coverage: true, cwd: dir, timeout: 30_000, killSignal: 'SIGKILL',
  });
  const log = checkedLog(dir, result);
  assertFlightProfile(result, log, cfg, property, dir);
  const status = property ? property === 'Service' ? 13 : 12 : 0;
  assert.equal(result.status, status, log);
  if (property) {
    console.log(label + ' detected ' + property);
  } else {
    for (const action of ['Settle','RootBatch','Ping','RetryBatch','Pipe','Flush','Close',
      'Dispatch','End','DemandRoot','ReadRoot','Demand','Serve']) {
      assert.match(log, new RegExp('^<' + action + ' .*: [1-9]\\d*:', 'm'));
    }
    const summary = log.match(drained);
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
