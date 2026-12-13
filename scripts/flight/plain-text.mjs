import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { profiles } from '../flight-plain-text-profiles.mjs';
import mutants from '../../tree/l4/flight-wire/plain-text.mutants.mjs';

requireFlightRunner(import.meta.url);

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight plain-text -- <new report directory>');
mkdirSync(out);
const module = 'FlightPlainText';
const base = new URL('../../tree/l4/flight-wire/' + module, import.meta.url);
const spec = readFileSync(new URL(base.href + '.tla'), 'utf8');
const cfg = readFileSync(new URL(base.href + '.cfg'), 'utf8');
const configured = profile => cfg.replace(/(HandleBytes|DefBytes|TextBytes) = \d+/g,
  (match, key) => key + ' = ' + profile.rows[['HandleBytes', 'DefBytes', 'TextBytes'].indexOf(key)].length);
assert.equal(configured(profiles.at(-1)), cfg);
const constants = cfg.slice(cfg.indexOf('CONSTANTS'), cfg.indexOf('SPECIFICATION'));

function run(label, source, config, status = 0, property) {
  const dir = resolve(out, label);
  mkdirSync(dir);
  const file = join(dir, module + '.tla');
  writeFileSync(file, source);
  writeFileSync(join(dir, module + '.cfg'), config);
  const result = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline',
    'exec', 'everystate', '-workers', '1', file], { encoding: 'utf8', timeout: 30_000 });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  assert.match(log, /everystate 0\.4\.7/);
  assert.equal(result.status, status, dir);
  if (property) {
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property) ' + property + ' (is|was) violated', 'm'));
    console.log(label + ' reached ' + property + ' violation');
  } else {
    assert.match(log, /Model checking completed\. No error has been found/);
    console.log(label + ' ' + log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m)[0]);
  }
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
