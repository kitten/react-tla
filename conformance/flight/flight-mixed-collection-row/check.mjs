import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moduleText } from './graphs.mjs';

assert.deepEqual(readFileSync('pnpm-lock.yaml'), readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)));
const modelDir = new URL('../../../tree/l4/flight-wire/', import.meta.url);
assert.equal(readFileSync(new URL('MixedCollectionGraphs.tla', modelDir), 'utf8'), moduleText);

const command = ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate'];
function run(args) {
  const result = spawnSync('pnpm', [...command, ...args], { encoding: 'utf8', timeout: 120_000 });
  assert.ifError(result.error);
  return { status: result.status, report: result.stdout + result.stderr };
}
const version = run(['-version']);
assert.equal(version.status, 0, version.report);
assert.equal(version.report.trim(), 'everystate 0.4.13');
const dir = mkdtempSync(join(tmpdir(), 'flight-mixed-collection-row-'));
const name = 'FlightMixedCollectionRow';
const path = fileURLToPath(new URL(name + '.tla', modelDir));
const config = readFileSync(new URL(name + '.cfg', modelDir), 'utf8');
try {
  for (const [fault, failure] of [
    ['none', null],
    ['fifo', 'Invariant Publication is violated'],
    ['early', 'Invariant Readiness is violated'],
    ['discovery', 'Invariant Roles is violated'],
    ['settlement', 'Invariant Roles is violated'],
    ['outline', 'Invariant Alias is violated'],
    ['demand', 'Temporal property Finishes was violated'],
  ]) {
    const cfg = join(dir, fault + '.cfg');
    writeFileSync(cfg, config.replace('Fault = "none"', `Fault = "${fault}"`));
    const { status, report } = run(['-workers', '1', '-metadir', join(dir, fault), '-config', cfg, path]);
    if (failure) {
      assert.notEqual(status, 0, report);
      assert(report.includes(failure), report);
      console.log(fault, failure);
    } else {
      assert.equal(status, 0, report);
      assert(report.includes('Model checking completed. No error has been found.'), report);
      console.log(report.trim());
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
