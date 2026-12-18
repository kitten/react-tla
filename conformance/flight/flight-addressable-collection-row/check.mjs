import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { author, cases, recipe } from './words.mjs';

const graphs = new Set();
const set = items => '{' + items.join(', ') + '}';
for (const scenario of cases) {
  const { rows, positions } = recipe(author(scenario), scenario.order);
  const need = rows.map(row => set(row.needs.map(id => positions.get(id)).sort((a, b) => a - b)));
  const binary = rows.flatMap((row, i) => row.binary ? [i + 1] : []);
  const results = [1, 2, 3].map(id => positions.get(id));
  const siblings = results.slice(0, 2).sort((a, b) => a - b);
  graphs.add(`[need |-> <<${need.join(', ')}>>, binary |-> ${set(binary)},
  root |-> ${positions.get(0)}, results |-> ${set([...siblings, results[2]])},
  siblings |-> ${set(siblings)}, alias |-> ${results[2]}]`);
}

const modelDir = new URL('../../../tree/l4/flight-wire/', import.meta.url);
const graphModule = `---- MODULE AddressableGraphs ----
AddressableGraphs == ${set([...graphs])}
====
`;
assert.equal(cases.length, 312);
assert.equal(graphs.size, 5);
assert.equal(readFileSync(new URL('AddressableGraphs.tla', modelDir), 'utf8'), graphModule);

const dir = mkdtempSync(join(tmpdir(), 'flight-addressable-collection-row-'));
const module = 'FlightAddressableCollectionRow';
const version = ['--config.verify-deps-before-run=false', '--offline', 'exec', 'everystate'];
try {
  const tool = spawnSync('pnpm', [...version, '-version'], { encoding: 'utf8' });
  assert.equal(tool.status, 0, tool.stderr);
  assert.equal(tool.stdout.trim(), 'everystate 0.4.13');
  const path = new URL(module + '.tla', modelDir);
  const config = readFileSync(new URL(module + '.cfg', modelDir), 'utf8');
  console.log(`${cases.length} recipes, ${graphs.size} dependency graphs`);
  for (const [fault, failure] of [
    ['none', null],
    ['publication', 'Invariant Publication is violated'],
    ['readiness', 'Invariant Readiness is violated'],
    ['service', 'Temporal property Finishes was violated'],
  ]) {
    const cfg = join(dir, fault + '.cfg');
    writeFileSync(cfg, config.replace('Fault = "none"', `Fault = "${fault}"`));
    const run = spawnSync('pnpm', [...version, '-workers', '1', '-config', cfg, fileURLToPath(path)],
      { encoding: 'utf8', timeout: 120_000 });
    assert.ifError(run.error);
    const report = run.stdout + run.stderr;
    if (failure) {
      assert.notEqual(run.status, 0, report);
      assert(report.includes(failure), report);
      console.log(`${fault}: ${failure}`);
    } else {
      assert.equal(run.status, 0, report);
      assert(report.includes('Model checking completed. No error has been found.'), report);
      console.log(run.stdout.trim());
    }
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
