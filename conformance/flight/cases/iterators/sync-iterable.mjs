import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { offlineEverystate, runEverystate, stageProfile, checkBound } from '../../../../src/checker/check-report.mjs';
import mutants from '../../../../tree/l4/flight-wire/sync-iterable.mutants.mjs';
import { profiles } from './fixtures/sync-iterable-profiles.mjs';

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight sync-iterable -- <new report directory>');
const reports = resolve(out);
mkdirSync(reports);
const name = 'FlightSyncIterable';
const base = new URL('../../../../tree/l4/flight-wire/' + name, import.meta.url);
const spec = readFileSync(new URL(base.href + '.tla'), 'utf8');
const cfg = readFileSync(new URL(base.href + '.cfg'), 'utf8');
const ends = profiles.map(({ rows }) => {
  let n = 0;
  return '<<' + rows.map(row => n += row.length).join(',') + '>>';
});
assert(spec.includes('ByteEnds == << ' + ends.join(', ') + ' >>[profile]'));

function run(label, source, config, property) {
  const cwd = join(reports, label);
  const file = stageProfile(cwd, name, source, config);
  const result = runEverystate(offlineEverystate, file, { workers: 1, timeout: 25_000, killSignal: 'SIGKILL' });
  checkBound(cwd, result, property, {
    iterable: true, initial: 6, rejection: label + ' reached ' + property + ' violation',
  });
}

const only = property => cfg.replace(/^(INVARIANTS|PROPERTY) .+\n/gm, '') +
  (property === 'Completes' ? 'PROPERTY ' : 'INVARIANT ') + property + '\n';

run('baseline', spec, cfg);
for (const { name: label, property, find, replace } of mutants) {
  assert.equal(spec.split(find).length, 2, label);
  run(label, spec.replace(find, replace), only(property), property);
}

for (const [label, condition] of [
  ['publish-before-pipe', 'Self /\\ ~piped /\\ producer.rows # {}'],
  ['retained-outline', 'Self /\\ recipes = {1} /\\ demand /\\ value = EmptyValue'],
  ['partial-root-after-outline', 'Self /\\ recipes = {1} /\\ pos > ByteEnds[1]'],
  ...[true, false].flatMap(self => {
    const branch = self ? 'Self' : '~Self';
    const name = self ? 'self' : 'distinct';
    return [
      [name + '-early-drain', branch + ' /\\ ~eof /\\ reader.pass = 3'],
      [name + '-late-root', branch + ' /\\ eof /\\ ~demand'],
      [name + '-late-drain', branch + ' /\\ eof /\\ value # EmptyValue /\\ reader.trace = <<>>'],
    ];
  }),
]) {
  const witness = spec.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(75));
  run(label, witness, only('Witness'), 'Witness');
}
