import {assertFlightProfile} from '../../../../src/flight/shared/profile-verdict.mjs';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { offlineEverystate, runEverystate } from '../../../../src/checker/check-report.mjs';

const module = 'FlightEvaluatedHost';
const source = readFileSync(new URL('../../../../tree/l4/flight-wire/' + module + '.tla', import.meta.url), 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'flight-evaluated-host-'));
const file = join(dir, module + '.tla');
try {
  const config = 'INIT Init\nNEXT Next\nINVARIANT Witness\n';
  writeFileSync(join(dir, module + '.cfg'), config);
  for (const [label, state] of [
    ['publication-before-pipe', 'row # NoValue /\\ ~piped'],
    ['demand-through-pear-interior', 'demanded /\\ cursor = 98 /\\ model = NoValue'],
    ['first-demand-after-eof', 'eof /\\ ~demanded /\\ model = NoValue'],
    ['decoded-before-eof', 'model # NoValue /\\ ~eof /\\ dom = NoValue'],
    ['committed-before-eof', 'dom # NoValue /\\ ~eof'],
    ['eof-before-commit', 'eof /\\ model # NoValue /\\ dom = NoValue'],
  ]) {
    writeFileSync(file, source.replace(/^====$/m, () => 'Witness == ~(' + state + ')\n===='));
    const result = runEverystate(offlineEverystate, file, { workers: 1, timeout: 15_000 });
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    assertFlightProfile(result, log, config, 'Witness', label);
    console.log('REACHED ' + label);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
