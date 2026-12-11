import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mutants from '../tree/l4/flight-wire/iterator-callbacks.mutants.mjs';
import returnMutants from '../tree/l4/flight-wire/return-callbacks.mutants.mjs';

const returns = process.argv[2] === '--returns';
const base = 'FlightIteratorCallbacks';
const model = returns ? 'FlightReturnCallbacks' : base;
const dir = fileURLToPath(new URL('../tree/l4/flight-wire/', import.meta.url));
const bin = fileURLToPath(new URL('../node_modules/.bin/everystate', import.meta.url));
const [out] = process.argv.slice(returns ? 3 : 2);
assert(out, 'usage: check-flight-iterator-callbacks.mjs [--returns] <new report dir>');
const report = resolve(out);
mkdirSync(report);
const deadline = Date.now() + 8 * 60_000;
function invoke(args, cwd) {
  const remaining = deadline - Date.now();
  assert(remaining > 0, 'callback batch deadline elapsed');
  const result = spawnSync(bin, args, {
    cwd, encoding: 'utf8', timeout: Math.min(120_000, remaining), killSignal: 'SIGKILL',
  });
  assert.ifError(result.error);
  return result;
}
assert.match(invoke(['-h'], report).stdout, /^everystate 0\.4\.7 /);

function run(label, profile, focus, { live = false, property, edit } = {}) {
  const cwd = join(report, label);
  mkdirSync(cwd);
  for (const name of new Set([base, model])) {
    const file = name + '.tla';
    let tla = readFileSync(join(dir, file), 'utf8');
    if (edit?.file === file) {
      assert.equal(tla.split(edit.find).length, 2, edit.name);
      tla = tla.replace(edit.find, () => edit.replace);
    }
    writeFileSync(join(cwd, file), tla);
  }
  let cfg = readFileSync(join(dir, model + (live ? '.alt' : '') + '.cfg'), 'utf8')
    .replace(/Profile = "[^"]+"/, 'Profile = "' + profile + '"')
    .replace(/Focus = \d+/, 'Focus = ' + focus);
  if (property) cfg = cfg.replace(/^(INVARIANTS|PROPERTY) .*$/m, (line, section) =>
    (section === 'INVARIANTS' ? 'INVARIANT' : section) + ' ' + property);
  writeFileSync(join(cwd, model + '.cfg'), cfg);
  const result = invoke(['-workers', '4', '-coverage', '1', model], cwd);
  const log = result.stdout + result.stderr;
  writeFileSync(join(cwd, 'check.log'), log);
  if (property) {
    assert.equal(result.status, live ? 13 : 12, log);
    assert.match(log, new RegExp('^Error: (Invariant|Temporal property) ' + property +
      ' (is|was) violated', 'm'));
    console.log(label + ': detected ' + property);
  } else {
    assert.equal(result.status, 0, log);
    assert.match(log, /Model checking completed\. No error has been found/);
    const counts = log.match(/^\d+ states generated, \d+ distinct states found, 0 states left on queue\./m);
    assert(counts, log);
    console.log(label + ': ' + counts[0]);
  }
}

if (returns) {
  for (const profile of ['scalar', 'record-inline', 'record-long', 'text']) {
    run(profile, profile, 2);
    run(profile + '-live', profile, 2, { live: true });
    for (const edit of returnMutants) {
      run(profile + '-' + edit.name, profile, 2, { live: Boolean(edit.config), property: edit.property, edit });
    }
  }
} else {
  for (const [profile, want] of [['zero', 3], ['mixed', 6], ['hint', 3]]) {
    for (let focus = 1; focus <= want; focus++) {
      const label = profile + '-' + focus;
      run(label, profile, focus);
      run(label + '-live', profile, focus, { live: true });
    }
  }
  for (const property of ['NoPendingList', 'NoUnattachedWrite', 'NoJobAfterEOF', 'NoNativeBetween']) {
    run(property, 'mixed', 1, { property });
  }
  for (const edit of mutants) {
    run(edit.name, 'mixed', 1, { live: Boolean(edit.config), property: edit.property, edit });
  }
}
