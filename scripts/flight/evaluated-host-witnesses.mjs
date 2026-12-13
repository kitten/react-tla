import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

requireFlightRunner(import.meta.url);

const module = 'FlightEvaluatedHost';
const source = readFileSync(new URL('../../tree/l4/flight-wire/' + module + '.tla', import.meta.url), 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'flight-evaluated-host-'));
const file = join(dir, module + '.tla');
try {
  writeFileSync(join(dir, module + '.cfg'), 'INIT Init\nNEXT Next\nINVARIANT Witness\n');
  for (const [label, state] of [
    ['publication-before-pipe', 'row # NoValue /\\ ~piped'],
    ['demand-through-pear-interior', 'demanded /\\ cursor = 98 /\\ model = NoValue'],
    ['first-demand-after-eof', 'eof /\\ ~demanded /\\ model = NoValue'],
    ['decoded-before-eof', 'model # NoValue /\\ ~eof /\\ dom = NoValue'],
    ['committed-before-eof', 'dom # NoValue /\\ ~eof'],
    ['eof-before-commit', 'eof /\\ model # NoValue /\\ dom = NoValue'],
  ]) {
    writeFileSync(file, source.replace(/^====$/m, () => 'Witness == ~(' + state + ')\n===='));
    const result = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline',
      'exec', 'everystate', '-workers', '1', file], { encoding: 'utf8', timeout: 15_000 });
    assert.ifError(result.error);
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    assert.equal(result.status, 12, log);
    assert.match(log, /^Error: Invariant Witness is violated\./m);
    console.log('REACHED ' + label);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
