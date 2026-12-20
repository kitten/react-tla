import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runEverystate, temporalCheck, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';
import mutants from '../../../../tree/l4/flight-wire/addressable-dag.mutants.mjs';

const [out, executable] = process.argv.slice(2);
assert(out && executable, 'usage: pnpm flight addressable-dag -- <new-report-dir> <native-everystate>');
const bin = resolve(executable);
const name = 'FlightAddressableDAG';
const base = new URL('../../../../tree/l4/flight-wire/' + name, import.meta.url);
const read = extension => readFileSync(new URL(base.href + extension), 'utf8');
const model = read('.tla'), cfg = read('.cfg');
const withoutChecks = cfg.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '');
mkdirSync(out);

function run(label, source, config, status = 0, property) {
  const cwd = resolve(out, label);
  stageProfile(cwd, name, source, config);
  const result = runEverystate(bin, name + '.tla', {
    workers: 2, coverage: true, cwd, timeout: 30_000, killSignal: 'SIGKILL',
  });
  reportProfile(cwd, result, label, status, property, { temporal: temporalCheck });
}

run('floating', model, cfg);
run('rooted', model, cfg.replace('FALSE\nSPECIFICATION', 'TRUE\nSPECIFICATION'));
for (const { name: label, property, find, replace } of mutants) {
  assert.equal(model.split(find).length, 2, label);
  const temporal = property === 'Complete';
  run(label, model.replace(find, () => replace),
    withoutChecks + (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n', temporal ? 13 : 12, property);
}
for (const [label, condition] of [
  ['p-publishes-first-q-granted-first', 'First = 1 /\\ 3 \\in Granted /\\ 1 \\notin Granted'],
  ['q-publishes-first-p-granted-first', 'First = 2 /\\ 1 \\in Granted /\\ 3 \\notin Granted'],
  ['all-published-before-pipe', '~piped /\\ Len(word) = 3'],
  ['early-root-and-handle-demand', 'received = 1 /\\ demanded = Demands'],
  ['eof-before-any-demand', 'eof /\\ demanded = {}'],
]) {
  run(label, model.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80)),
    withoutChecks + 'INVARIANT Witness\n', 12, 'Witness');
}
