import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { offlineEverystate, runEverystate, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';
import { profiles } from './fixtures/plain-text-profiles.mjs';
import mutants from '../../../../tree/l4/flight-wire/plain-text.mutants.mjs';

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight plain-text -- <new report directory>');
mkdirSync(out);
const module = 'FlightPlainText';
const base = new URL('../../../../tree/l4/flight-wire/' + module, import.meta.url);
const spec = readFileSync(new URL(base.href + '.tla'), 'utf8');
const cfg = readFileSync(new URL(base.href + '.cfg'), 'utf8');
const configured = profile => cfg.replace(/(HandleBytes|DefBytes|TextBytes) = \d+/g,
  (match, key) => key + ' = ' + profile.rows[['HandleBytes', 'DefBytes', 'TextBytes'].indexOf(key)].length);
assert.equal(configured(profiles.at(-1)), cfg);
const constants = cfg.slice(cfg.indexOf('CONSTANTS'), cfg.indexOf('SPECIFICATION'));

function run(label, source, config, status = 0, property) {
  const dir = resolve(out, label);
  const file = stageProfile(dir, module, source, config);
  const result = runEverystate(offlineEverystate, file, { workers: 1, timeout: 30_000 });
  reportProfile(dir, result, label, status, property);
}
for (const profile of profiles) run(profile.name, spec, configured(profile));

for (const { name, property, find, replace } of mutants) {
  assert.equal(spec.split(find).length, 2, name);
  const temporal = property === 'Completes';
  run(name, spec.replace(find, () => replace), temporal ? cfg : constants + 'INIT Init\nNEXT Next\nINVARIANT ' + property + '\n',
    temporal ? 13 : 12, property);
}

for (const [label, condition] of [
  ['publication-before-pipe', '~piped /\\ sent = Rows'],
  ['demand-at-definition', '"text" \\in demanded /\\ "def" \\in retained /\\ "text" \\notin retained'],
  ['all-rows-before-root-observation', 'retained = Rows /\\ observed = {} /\\ ~eof'],
  ['text-demand-after-eof', 'eof /\\ observed = {"handle"} /\\ demanded = {"handle"}'],
]) {
  const witness = spec.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80));
  run(label, witness, constants + 'INIT Init\nNEXT Next\nINVARIANT Witness\n', 12, 'Witness');
}
