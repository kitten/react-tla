import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { offlineEverystate, runEverystate, stageProfile, reportProfile } from '../../../../src/checker/check-report.mjs';
import { profiles } from './fixtures/inline-token-profiles.mjs';

const [out] = process.argv.slice(2);
assert(out, 'usage: pnpm flight inline-tokens -- <new report directory>');
mkdirSync(out);
const module = 'FlightInlineTokens';
const base = new URL('../../../../tree/l4/flight-wire/' + module, import.meta.url);
const spec = readFileSync(new URL(base.href + '.tla'), 'utf8');
const cfg = readFileSync(new URL(base.href + '.cfg'), 'utf8');
const configured = profile => cfg.replace('RootBytes = 79', 'RootBytes = ' + profile.rows[0].length)
  .replace('ResultBytes = 15', 'ResultBytes = ' + (profile.rows[1]?.length ?? 0));
const promise = profiles.find(p => p.promise);
assert.equal(configured(promise), cfg);

function run(label, source, config, status = 0, property) {
  const dir = resolve(out, label);
  const file = stageProfile(dir, module, source, config);
  const result = runEverystate(offlineEverystate, file, { workers: 1, timeout: 20_000 });
  reportProfile(dir, result, label, status, property);
}
for (const profile of profiles) run(profile.name, spec, configured(profile));

for (const [label, property, before, after] of [
  ['publish-prefix', 'FIFO', 'Boundary(i) <= n}', 'Boundary(i) - 1 <= n}'],
  ['close-before-result', 'FIFO', '~closed /\\ published = Count', '~closed /\\ published > 0'],
  ['grant-without-receipt', 'Ready', 'i \\in (demanded \\cap retained) \\ observed', 'i \\in demanded \\ observed'],
  ['lose-result-service', 'Completes', '/\\ i \\in (demanded', '/\\ i # 2 /\\ i \\in (demanded'],
  ['unfair-service', 'Completes', ' /\\ WF_vars(Next)', ''],
]) {
  assert.equal(spec.split(before).length, 2, label);
  const temporal = property === 'Completes';
  run(label, spec.replace(before, after), temporal ? cfg : 'CONSTANTS RootBytes = 79 ResultBytes = 15\nINIT Init\nNEXT Next\nINVARIANT ' + property + '\n',
    temporal ? 13 : 12, property);
}

for (const [label, condition] of [
  ['late-pipe', '~piped /\\ published = 2'],
  ['late-root', 'eof /\\ demanded = {}'],
  ['early-result', '2 \\in demanded /\\ 2 \\notin retained'],
  ['late-result', 'eof /\\ 1 \\in observed /\\ 2 \\notin demanded'],
]) {
  const witness = spec.replace(/^=+$/m, 'Witness == ~(' + condition + ')\n' + '='.repeat(80));
  run(label, witness, 'CONSTANTS RootBytes = 79 ResultBytes = 15\nINIT Init\nNEXT Next\nINVARIANT Witness\n', 12, 'Witness');
}
