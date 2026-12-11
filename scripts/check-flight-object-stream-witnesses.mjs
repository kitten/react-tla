import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [out] = process.argv.slice(2);
assert(out, 'usage: check-flight-object-stream-witnesses.mjs <new report directory>');
mkdirSync(out);
const name = 'FlightObjectStream';
const source = readFileSync(new URL('../tree/l4/flight-wire/' + name + '.tla', import.meta.url), 'utf8');

for (const [label, condition] of [
  ['wake-before-successor', 'profile = "text" /\\ effects = <<1>> /\\ "text" \\notin Seen'],
  ['wake-between-successor-and-close', 'profile = "view" /\\ effects = <<1, 2>> /\\ "C" \\notin Seen'],
  ['close-owed-with-live-reader', 'pending /\\ owed = <<1, 2, 3>> /\\ effects = <<>>'],
  ['partial-view-with-waiting-reader', 'profile = "view" /\\ pending /\\ cursor % 2 = 1 /\\ word[(cursor+1) \\div 2] = "view" /\\ 2 \\notin granted'],
  ['retained-before-first-demand', 'eof /\\ effects = <<1, 2, 3>> /\\ reads = <<>> /\\ ~pending'],
  ['control-done-before-eof', 'Control /\\ reads = <<1, 2>> /\\ ~eof'],
]) {
  const dir = resolve(out, label);
  mkdirSync(dir);
  const file = join(dir, name + '.tla');
  writeFileSync(file, source.replace(/^=+$/m, end => 'Witness == ~(' + condition + ')\n' + end));
  writeFileSync(join(dir, name + '.cfg'), 'CHECK_DEADLOCK FALSE\nINIT Init\nNEXT Next\nINVARIANT Witness\n');
  const result = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline',
    'exec', 'everystate', '-workers', '1', file], { encoding: 'utf8', timeout: 10_000 });
  const log = result.stdout + result.stderr;
  writeFileSync(join(dir, 'check.log'), log);
  assert.ifError(result.error);
  assert.equal(result.status, 12, log);
  assert.match(log, /Invariant Witness is violated/);
  console.log(label + ' reached');
}
