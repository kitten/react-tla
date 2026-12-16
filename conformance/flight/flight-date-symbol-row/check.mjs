import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mutants from '../../../tree/l4/flight-wire/date-symbol-row.mutants.mjs';

const spec = 'tree/l4/flight-wire/FlightDateSymbolRow';
const source = readFileSync(spec + '.tla', 'utf8');
const config = readFileSync(spec + '.cfg', 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'flight-date-symbol-row-'));
const probe = join(dir, 'FlightDateSymbolRow');

function run(path, status, verdict) {
  const proc = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', '-workers', '1', '-coverage', '1', '-config', path + '.cfg', path + '.tla'],
  { encoding: 'utf8', timeout: 120_000 });
  assert.ifError(proc.error);
  assert.equal(proc.status, status, proc.stdout + proc.stderr);
  const line = proc.stdout.split('\n').find(line => line.includes(verdict));
  assert(line, proc.stdout + proc.stderr);
  console.log(status === 0 && path === spec ? proc.stdout.trim() : line);
}

function mutate(from, to) {
  assert.equal(source.split(from).length, 2, from);
  writeFileSync(probe + '.tla', source.replace(from, () => to));
}

const success = 'Model checking completed. No error has been found.';
try {
  run(spec, 0, success);
  writeFileSync(probe + '.tla', source);
  for (const property of ['NoLateRootKey', 'NoForeignWait', 'NoReverse', 'NoAfterEnd']) {
    writeFileSync(probe + '.cfg', config + 'INVARIANT ' + property + '\n');
    run(probe, 12, 'Invariant ' + property + ' is violated');
  }
  for (const { find, replace, property } of mutants) {
    mutate(find, replace);
    const temporal = property === 'Completes';
    writeFileSync(probe + '.cfg', config.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '') +
      (temporal ? 'PROPERTY ' : 'INVARIANT ') + property + '\n');
    run(probe, temporal ? 13 : 12, temporal ? 'Temporal property Completes was violated' :
      'Invariant ' + property + ' is violated');
  }
  mutate('Emit(a, IF Len(regular) = 0 THEN 0 ELSE 1, FALSE)', 'Emit(a, 0, FALSE)');
  writeFileSync(probe + '.cfg', config + 'INVARIANT NoLateRootKey\n');
  run(probe, 0, success);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
