import { requireFlightRunner } from './worker.mjs';
// Q69 checks for LLPs 0156 B40 and 0157 B23.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import multi from '../../tree/l4/flight-wire/multi-handle.mutants.mjs';
import repeatable from '../../tree/l4/flight-wire/repeatable-readers.mutants.mjs';

requireFlightRunner(import.meta.url);

const models = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const [reports, checker] = process.argv.slice(2);
assert(reports && checker, 'usage: pnpm flight mixed-iterators -- <new report dir> <native-everystate>');
const bin = resolve(checker);
assert.match(spawnSync(bin, ['-h'], { encoding: 'utf8', timeout: 3000 }).stdout, /^everystate 0\.4\.7 /);
mkdirSync(reports);
const deadline = Date.now() + 9 * 60_000;

function run(model, label, cfg, source, expected, actions = []) {
  const cwd = resolve(reports, model + '-' + label);
  mkdirSync(cwd);
  writeFileSync(join(cwd, model + '.tla'), source);
  writeFileSync(join(cwd, 'check.cfg'), cfg);
  assert(deadline > Date.now(), 'check batch timed out');
  const result = spawnSync(bin, ['-workers', '4', '-coverage', '1', '-config', 'check.cfg', model + '.tla'],
    { cwd, encoding: 'utf8', timeout: Math.min(120_000, deadline - Date.now()), killSignal: 'SIGKILL' });
  const log = (result.stdout ?? '') + (result.stderr ?? '');
  writeFileSync(join(cwd, 'check.log'), log);
  if (expected) {
    const match = log.match(/^Error: (?:Invariant|Temporal propert(?:y|ies)) (.+) (?:is|was|were) violated\./m);
    assert([12, 13].includes(result.status) && match?.[1].split(/,? and |, /).includes(expected), cwd);
    console.log(label + ': detected ' + expected);
  } else {
    const summary = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
    assert(result.status === 0 && summary && log.includes('Model checking completed. No error has been found'), cwd);
    for (const action of actions) {
      assert.match(log, new RegExp('^<' + action + ' line [^\\n]+>: \\d+:[1-9]\\d*$', 'm'), cwd);
    }
    console.log(model + ' ' + label + ': ' + summary[0]);
  }
}

for (const [model, controls, actions, witnesses] of [
  ['FlightMultiHandle', multi, ['RootWalk', 'React', 'Write', 'Dispatch', 'Call'],
    { main: ['NoInterleave', 'NoReservedSurplus', 'NoFastSurplus'],
      alt: ['NoReservedSurplus', 'NoFastSurplus'] }],
  ['FlightRepeatableReaders', repeatable, ['RootWalk', 'Emit', 'Dispatch', 'Call'],
    { main: ['NoLateRetainedRead', 'NoSharedSurplus', 'SurplusAlwaysShared'],
      alt: ['NoXReservedSurplus', 'NoXFastSurplus'] }],
]) {
  const source = readFileSync(join(models, model + '.tla'), 'utf8');
  for (const [profile, suffix] of [['main', ''], ['alt', '.alt'], ['zero', '.zero']]) {
    const cfg = readFileSync(join(profile === 'zero' ? join(models, 'manual-configs') : models,
      model + suffix + '.cfg'), 'utf8');
    const safety = cfg.replace('SPECIFICATION Spec', 'SPECIFICATION SafetySpec').replace(/^PROPERTIES.*\n/m, '');
    const fair = cfg.replace(/^INVARIANTS.*\n/m, '');
    const only = safety.replace(/^INVARIANTS.*\n/m, '');
    run(model, profile + '-safety', safety, source, null, actions);
    run(model, profile + '-fair', fair, source, null, actions);
    for (const invariant of witnesses[profile] ?? []) {
      run(model, profile + '-' + invariant, only + 'INVARIANT ' + invariant + '\n', source, invariant);
    }
    for (const edit of controls.filter(edit => profile !== 'zero' && (edit.config ?? model + '.cfg') === model + suffix + '.cfg')) {
      assert.equal(source.split(edit.find).length, 2, edit.name);
      const temporal = edit.property === 'EventuallyCompletes';
      const cfg = temporal ? fair : only + 'INVARIANT ' + edit.property + '\n';
      run(model, edit.name, cfg, source.replace(edit.find, edit.replace), edit.property);
    }
  }
}
