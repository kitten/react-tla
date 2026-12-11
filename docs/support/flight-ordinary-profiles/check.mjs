import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mutants from '../../../tree/l4/flight-wire/ordinary-profiles.mutants.mjs';

const path = 'tree/l4/flight-wire/FlightOrdinaryProfiles';
const src = readFileSync(path + '.tla', 'utf8');
const cfg = readFileSync(path + '.cfg', 'utf8');
const dir = mkdtempSync(join(tmpdir(), 'ordinary-profiles-'));
const probe = join(dir, 'FlightOrdinaryProfiles');

function run(path, rc, verdict) {
  const run = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', '-workers', '1', '-coverage', '1', '-config', path + '.cfg', path + '.tla'],
  { encoding: 'utf8', timeout: 150_000 });
  assert.ifError(run.error);
  assert.equal(run.status, rc, run.stdout + run.stderr);
  const detail = run.stdout.split('\n').find(line => line.includes(verdict));
  assert(detail, run.stdout + run.stderr);
  if (rc === 0) console.log(run.stdout.trim());
  else console.log(detail);
}

try {
  run(path, 0, 'Model checking completed. No error has been found.');
  writeFileSync(probe + '.tla', src);
  for (const property of ['NoSeparatePFlush', 'NoReverse', 'NoPostEOF', 'NoPreEOFResult']) {
    writeFileSync(probe + '.cfg', cfg + 'INVARIANT ' + property + '\n');
    run(probe, 12, 'Invariant ' + property + ' is violated');
  }
  for (const { name, property, find, replace } of mutants) {
    assert.equal(src.split(find).length, 2, name);
    writeFileSync(probe + '.tla', src.replace(find, () => replace));
    const temporal = property === 'Completes';
    const header = temporal ? 'PROPERTY ' : 'INVARIANT ';
    writeFileSync(probe + '.cfg', cfg.replace(/^(INVARIANTS|PROPERTY) .*\n/gm, '') + header + property + '\n');
    run(probe, temporal ? 13 : 12,
      temporal ? 'Temporal property ' + property + ' was violated' : 'Invariant ' + property + ' is violated');
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
