import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

requireFlightRunner(import.meta.url);

const [output, checker = 'everystate'] = process.argv.slice(2);
assert(output, 'usage: pnpm flight metadata-ledger-bound -- <new-report-dir> [everystate]');
const report = resolve(output);
mkdirSync(report);
const name = 'FlightMetadataLedgerBound';
const model = readFileSync(new URL(`../../tree/l4/flight-wire/${name}.tla`, import.meta.url), 'utf8');

function run(fault, violation, witness) {
  const dir = join(report, witness?.[0] ?? fault);
  mkdirSync(dir);
  const source = witness ? model.replace(/^=+$/m, `Witness == ~(${witness[1]})\n$&`) : model;
  const temporal = violation === 'Completes';
  const checks = violation ? [`${temporal ? 'PROPERTY' : 'INVARIANT'} ${violation}`] :
    ['INVARIANTS Inventory Publication', 'PROPERTY Completes'];
  writeFileSync(join(dir, name + '.tla'), source);
  writeFileSync(join(dir, name + '.cfg'),
    ['CHECK_DEADLOCK FALSE', 'SPECIFICATION Spec', `CONSTANT Fault = "${fault}"`, ...checks, ''].join('\n'));
  const run = spawnSync(checker, ['-workers', '1', name + '.tla'], { cwd: dir, encoding: 'utf8', timeout: 30000 });
  const log = (run.stdout ?? '') + (run.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(run.error);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(run.status, violation ? temporal ? 13 : 12 : 0, log);
  if (violation) {
    assert(log.includes(temporal ? 'Temporal property ' + violation + ' was violated' :
      'Invariant ' + violation + ' is violated'), log);
    console.log(`${witness?.[0] ?? fault}: ${violation} violation`);
  } else {
    assert.match(log, /Finished computing initial states: 16 distinct states/);
    assert.match(log, /Checking temporal properties for the complete state space/);
    console.log(log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
}

run('none');
run('first-end', 'Inventory');
run('late-entry', 'Inventory');
run('early-total', 'Publication');
run('split-alias', 'Publication');
run('skip-log', 'Completes');
for (const [label, condition] of [
  ['empty-comma', 'empty /\\ \\E c \\in Channels : "view" \\in Rows(Prefix(c)) /\\ "view" \\notin installed'],
  ['log-before-root', 'split /\\ Has("log") /\\ ~HostReady'],
  ['main-end-before-metadata', 'split /\\ ends = {1} /\\ ~HostReady'],
  ['late-root-total-before-result', 'split /\\ ends = {1} /\\ Has("total") /\\ ~ResultReady'],
  ['late-demand', 'close /\\ ~demand'],
]) run('none', 'Witness', [label, condition]);
