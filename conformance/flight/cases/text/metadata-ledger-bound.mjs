import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runEverystate, stageBound, checkBound } from '../../../../src/checker/check-report.mjs';

const [output, checker = 'everystate'] = process.argv.slice(2);
assert(output, 'usage: pnpm flight metadata-ledger-bound -- <new-report-dir> [everystate]');
const report = resolve(output);
mkdirSync(report);
const name = 'FlightMetadataLedgerBound';
const model = readFileSync(new URL(`../../../../tree/l4/flight-wire/${name}.tla`, import.meta.url), 'utf8');

function run(fault, violation, witness) {
  const dir = join(report, witness?.[0] ?? fault);
  stageBound(dir, name, model, fault, violation, witness?.[1], 'Inventory Publication');
  const result = runEverystate(checker, name + '.tla', { workers: 1, cwd: dir, timeout: 30_000 });
  checkBound(dir, result, violation, {
    initial: 16, rejection: (witness?.[0] ?? fault) + ': ' + violation + ' violation',
  });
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
