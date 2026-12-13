import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import mutants from '../../tree/l4/flight-wire/iterator-callbacks.mutants.mjs';
import returnMutants from '../../tree/l4/flight-wire/return-callbacks.mutants.mjs';
import textYieldMutants from '../../tree/l4/flight-wire/text-yield-return-callbacks.mutants.mjs';

import longFieldsMutants from '../../tree/l4/flight-wire/long-fields-callbacks.mutants.mjs';
import recordYieldMutants from '../../tree/l4/flight-wire/record-yield-callbacks.mutants.mjs';
import rootBlobMutants from '../../tree/l4/flight-wire/root-blob-callbacks.mutants.mjs';

import blobMutants from '../../tree/l4/flight-wire/blob-outcome-callbacks.mutants.mjs';

requireFlightRunner(import.meta.url);

const blobs = process.argv[2] === '--blob-outcomes';
const rootBlob = process.argv[2] === '--root-blob';
const longFields = process.argv[2] === '--long-fields';
const recordYields = process.argv[2] === '--record-yields';
const textYields = process.argv[2] === '--text-yield-returns';
const returns = longFields || textYields || process.argv[2] === '--returns';
const base = 'FlightIteratorCallbacks';
const returnModel = 'FlightReturnCallbacks';
const model = rootBlob ? 'FlightRootBlobCallbacks' : blobs ? 'FlightBlobOutcomeCallbacks' : recordYields ? 'FlightRecordYieldCallbacks' : longFields ? 'FlightLongFieldsCallbacks' : textYields ? 'FlightTextYieldReturnCallbacks' : returns ? returnModel : base;
const dir = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const bin = fileURLToPath(new URL('../../node_modules/.bin/everystate', import.meta.url));
const [out] = process.argv.slice(returns || recordYields || blobs || rootBlob ? 3 : 2);
assert(out, 'usage: pnpm flight iterator-callbacks -- [--returns|--text-yield-returns|--long-fields|--record-yields|--blob-outcomes|--root-blob] <new report dir>');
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
  for (const name of new Set([base, model, ...(textYields || longFields ? [returnModel] : [])])) {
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

if (rootBlob) {
  const profile = 'root-blob-two';
  run(profile, profile, 2);
  run(profile + '-live', profile, 2, { live: true });
  for (const edit of rootBlobMutants) {
    run(edit.name, profile, 2, { live: Boolean(edit.config), property: edit.property, edit });
  }
} else if (blobs) {
  for (const windows of [1, 2]) for (const order of ['early', 'yu', 'uy']) for (const focus of [1, 2]) {
    const profile = 'blob-' + windows + '-' + order;
    const label = profile + '-' + focus;
    run(label, profile, focus);
    run(label + '-live', profile, focus, { live: true });
    // Exercise controls on the two canonical cuts, with the other model
    // arriving first and the selected recipe exposed before its model.
    if ((focus === 1 && order === 'uy') || (focus === 2 && order === 'yu')) {
      for (const edit of blobMutants) {
        run(label + '-' + edit.name, profile, focus, { live: Boolean(edit.config), property: edit.property, edit });
      }
    }
  }
} else if (recordYields) {
  for (const [profile, focus] of [['one-record', 1], ['adjacent-records', 2], ['record-text', 1]]) {
    run(profile, profile, focus);
    run(profile + '-live', profile, focus, { live: true });
    for (const edit of recordYieldMutants) {
      run(profile + '-' + edit.name, profile, focus, { live: Boolean(edit.config), property: edit.property, edit });
    }
  }
} else if (returns) {
  const profiles = longFields ? ['long-fields-one', 'long-fields-distinct', 'long-fields-equal'] :
    textYields ? ['text-yield-scalar', 'text-yield-record', 'text-yield-text'] :
    ['scalar', 'record-inline', 'record-long', 'text'];
  const focus = textYields ? 3 : 2;
  for (const profile of profiles) {
    run(profile, profile, focus);
    run(profile + '-live', profile, focus, { live: true });
    for (const edit of longFields ? longFieldsMutants : textYields ? textYieldMutants : returnMutants) {
      if (edit.name === 'long-fields-swap-writer-references' && profile !== 'long-fields-distinct') continue;
      run(profile + '-' + edit.name, profile, focus, { live: Boolean(edit.config), property: edit.property, edit });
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
