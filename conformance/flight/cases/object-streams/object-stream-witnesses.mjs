import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { offlineEverystate, runEverystate } from '../../../../src/checker/check-report.mjs';

const [out, mode] = process.argv.slice(2);
assert(out, 'usage: pnpm flight object-stream-witnesses -- <new report directory> [--ready-models]');
assert(mode === undefined || mode === '--ready-models');
mkdirSync(out);
const mixed = mode === '--ready-models';
const name = mixed ? 'FlightObjectStreamModels' : 'FlightObjectStream';
const source = readFileSync(new URL('../../../../tree/l4/flight-wire/' + name + '.tla', import.meta.url), 'utf8');

const witnesses = mixed ? [
  ['prefix-before-head', 'reads = <<1>> /\\ "head" \\notin Seen'],
  ['two-pending-models-and-close', 'pending /\\ reads = <<1>> /\\ listeners = << <<2, 3>>, <<4, 5>>, <<6, 7>> >>'],
  ['wake-before-second-model', 'effects = <<1, 2, 3, 4, 5>> /\\ "last" \\notin Seen'],
  ['done-before-eof', 'reads = <<1, 2, 3, 4, 5, 6, 7>> /\\ ~eof'],
  ['first-demand-after-eof', 'eof /\\ pending /\\ reads = <<>>'],
] : [
  ['wake-before-successor', 'profile = "text" /\\ effects = <<1>> /\\ "text" \\notin Seen'],
  ['wake-between-successor-and-close', 'profile = "view" /\\ effects = <<1, 2>> /\\ "C" \\notin Seen'],
  ['close-owed-with-live-reader', 'pending /\\ owed = <<1, 2, 3>> /\\ effects = <<>>'],
  ['partial-view-with-waiting-reader', 'profile = "view" /\\ pending /\\ cursor % 2 = 1 /\\ word[(cursor+1) \\div 2] = "view" /\\ 2 \\notin granted'],
  ['retained-before-first-demand', 'eof /\\ effects = <<1, 2, 3>> /\\ reads = <<>> /\\ ~pending'],
  ['control-done-before-eof', 'Control /\\ reads = <<1, 2>> /\\ ~eof'],
];

for (const [label, condition] of witnesses) {
  const dir = resolve(out, label);
  mkdirSync(dir);
  const file = join(dir, name + '.tla');
  writeFileSync(file, source.replace(/^=+$/m, end => 'Witness == ~(' + condition + ')\n' + end));
  const config = 'CHECK_DEADLOCK FALSE\nINIT Init\nNEXT Next\nINVARIANT Witness\n';
  writeFileSync(join(dir, name + '.cfg'), config);
  const result = runEverystate(offlineEverystate, file, { workers: 1, timeout: 10_000 });
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, 'check.log'), log);
  assertFlightProfile(result, log, config, 'Witness', label);
  console.log(label + ' reached');
}
