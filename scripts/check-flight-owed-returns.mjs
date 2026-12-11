import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import completionMutants from '../tree/l4/flight-wire/owed-return-completion.mutants.mjs';
import owedMutants from '../tree/l4/flight-wire/surplus-owed.mutants.mjs';
import transferMutants from '../tree/l4/flight-wire/surplus-transfer.mutants.mjs';

const models = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const native = fileURLToPath(new URL('../node_modules/everystate/native/' +
  process.platform + '-' + process.arch + '/everystate', import.meta.url));
const [out, checker = native] = process.argv.slice(2);
assert(out, 'usage: check-flight-owed-returns.mjs <new report dir> [native-everystate]');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8' }).stdout, /^everystate 0\.4\.7 /);
const reports = resolve(out);
mkdirSync(reports);
const deadline = Date.now() + 8 * 60_000;

function run(dir, model, cfg, expected, edit) {
  const path = join(reports, dir);
  mkdirSync(path);
  for (const file of readdirSync(models).filter(file => file.endsWith('.tla'))) {
    cpSync(join(models, file), join(path, file));
  }
  if (edit) {
    const file = join(path, edit.file);
    const original = readFileSync(file, 'utf8');
    assert.equal(original.split(edit.find).length, 2, edit.name);
    writeFileSync(file, original.replace(edit.find, edit.replace));
  }
  writeFileSync(join(path, 'check.cfg'), cfg);
  const remaining = deadline - Date.now();
  assert(remaining > 0, 'check batch deadline elapsed');
  const result = spawnSync(bin, ['-workers', '4', '-coverage', '1', '-config', 'check.cfg', model + '.tla'],
    { cwd: path, encoding: 'utf8', timeout: Math.min(120_000, remaining), killSignal: 'SIGKILL' });
  const log = result.stdout + result.stderr;
  writeFileSync(join(path, 'check.log'), log);
  const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
  if (expected) {
    const failure = log.match(/^Error: (?:Invariant|Temporal propert(?:y|ies)) (.+) (?:is|was|were) violated\./m);
    assert([12, 13].includes(result.status) && failure?.[1].split(/,? and |, /).includes(expected), path);
  } else {
    assert(result.status === 0 && summary && log.includes('Model checking completed. No error has been found'),
      path);
  }
  console.log(dir + ': ' + (expected ? 'detected ' + expected : summary[0]));
}

for (const [label, family] of [['scalar', 'Return'], ['record-inline', 'Record'],
  ['record-long', 'Record'], ['text', 'Text']]) {
  const model = 'FlightSurplus' + family + 'Owed';
  const base = readFileSync(join(models, model + '.cfg'), 'utf8');
  const bounded = readFileSync(join(models, model + '.alt.cfg'), 'utf8');
  let constants = bounded.match(/^CONSTANTS\n[\s\S]+?(?=^INVARIANTS )/m)[0];
  if (label === 'record-inline') constants = constants.replace('RetP = 1', 'RetP = 0')
    .replace('PBytes = {303, 503}', 'PBytes = {303}')
    .replace('RBytes = {102, 203, 305, 404, 505, 606, 706}', 'RBytes = {102, 203, 305, 404, 506, 606}');
  const configure = (spec, checks) =>
    'SPECIFICATION ' + spec + '\n' + constants + checks + '\nCHECK_DEADLOCK FALSE\n';
  const safety = family === 'Return' ? 'CSpec' : 'PSpec';
  run(label + '-safety', model, configure(safety, 'INVARIANTS SurplusRelation ReturnOwnership'));
  run(label + '-completion', model, configure('OFairSpec', 'PROPERTY CompletedProgram'));
  for (const mutant of completionMutants.filter(m => m.module === model + '.tla')) {
    const spec = mutant.property === 'CompletedProgram' ? 'OFairSpec' : safety;
    const check = mutant.property === 'CompletedProgram' ? 'PROPERTY' : 'INVARIANT';
    run(label + '-' + mutant.name, model, configure(spec, check + ' ' + mutant.property),
      mutant.property, mutant);
  }
  if (label !== 'record-inline') {
    run(label + '-legacy', model, base);
    for (const mutant of [...owedMutants, ...transferMutants].filter(m => (m.module ?? m.file) === model + '.tla')) {
      run(mutant.name, model, base, mutant.property, mutant);
    }
  }
}
