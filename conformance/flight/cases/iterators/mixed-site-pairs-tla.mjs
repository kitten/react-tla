import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import { checkVersion, runEverystate } from '../../../../src/checker/check-report.mjs';

const [checker, workers = '1'] = process.argv.slice(2);
assert(checker, 'usage: pnpm flight mixed-site-pairs-tla -- <everystate> [workers]');
const bin = resolve(checker);
checkVersion(bin);
const model = fileURLToPath(new URL('../../../../tree/l4/flight-wire/FlightMixedSitePairs.tla', import.meta.url));
const config = readFileSync(model.replace(/\.tla$/, '.cfg'), 'utf8');
const scratch = mkdtempSync(join(tmpdir(), 'flight-mixed-site-pair-controls-'));

function check(cfg, expected) {
  const file = join(scratch, 'site-pair.cfg');
  writeFileSync(file, cfg);
  const run = runEverystate(bin, model, { workers, config: file });
  const output = run.stdout + run.stderr;
  assertFlightProfile(run, output, cfg, expected, 'FlightMixedSitePairs');
  return output;
}

function control(profile, fault, property) {
  check(config
    .replace(/^  Profiles = .*$/m, `  Profiles = {"${profile}"}`)
    .replace('Fault = "none"', `Fault = "${fault}"`)
    .replace('FairService = TRUE', `FairService = ${fault === 'none' ? 'FALSE' : 'TRUE'}`)
    .replace(/^PROPERTIES .*$/m, `PROPERTY ${property}`), property);
  console.log(profile, property, 'control detected');
}

try {
  const output = check(config);
  assert.match(output, /^Finished computing initial states: 556 distinct states generated/m);
  console.log(output.trim());
  for (const profile of ['x-main', 'x-alt', 'X-main', 'X-alt']) {
    control(profile, 'order', 'Order');
  }
  control('X-main', 'selection', 'Selection');
  control('x-main', 'delivery', 'Delivery');
  control('x-main', 'none', 'Complete');
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
