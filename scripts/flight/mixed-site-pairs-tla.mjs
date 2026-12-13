import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

requireFlightRunner(import.meta.url);

const [checker, workers = '1'] = process.argv.slice(2);
assert(checker, 'usage: pnpm flight mixed-site-pairs-tla -- <everystate> [workers]');
const bin = resolve(checker);
const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightMixedSitePairs.tla', import.meta.url));
const config = readFileSync(model.replace(/\.tla$/, '.cfg'), 'utf8');
const scratch = mkdtempSync(join(tmpdir(), 'flight-mixed-site-pair-controls-'));

function check(cfg) {
  const file = join(scratch, 'site-pair.cfg');
  writeFileSync(file, cfg);
  const run = spawnSync(bin, ['-workers', workers, '-config', file, model], { encoding: 'utf8' });
  assert.ifError(run.error);
  if (run.signal) assert.fail(`checker terminated by ${run.signal}`);
  return { status: run.status, output: run.stdout + run.stderr };
}

function control(profile, fault, property, expectedStatus, diagnostic) {
  const { status, output } = check(config
    .replace(/^  Profiles = .*$/m, `  Profiles = {"${profile}"}`)
    .replace('Fault = "none"', `Fault = "${fault}"`)
    .replace('FairService = TRUE', `FairService = ${fault === 'none' ? 'FALSE' : 'TRUE'}`)
    .replace(/^PROPERTIES .*$/m, `PROPERTY ${property}`));
  assert.equal(status, expectedStatus, output);
  assert.match(output, diagnostic);
  console.log(profile, property, 'control detected');
}

try {
  const { status, output } = check(config);
  assert.equal(status, 0, output);
  assert.match(output, /556 distinct states generated/);
  assert.match(output, /No error has been found/);
  console.log(output.trim());
  for (const profile of ['x-main', 'x-alt', 'X-main', 'X-alt']) {
    control(profile, 'order', 'Order', 13, /property Order is violated/i);
  }
  control('X-main', 'selection', 'Selection', 13, /property Selection is violated/i);
  control('x-main', 'delivery', 'Delivery', 13, /property Delivery is violated/i);
  control('x-main', 'none', 'Complete', 13, /Temporal propert.*violated/i);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
