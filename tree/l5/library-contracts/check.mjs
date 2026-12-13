import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkModule } from '../../../scripts/checker.mjs';
import { moduleIndex, moduleLibraries } from '../../../scripts/specs.mjs';
import { checkPublicBoundary, library, tree } from './public-contracts.mjs';

const boundary = checkPublicBoundary();
console.log(`PASS public boundary: ${boundary.modules} library modules, ${boundary.assumptions.join(', ')}`);
const modules = moduleIndex(tree);
const scratch = mkdtempSync(join(tmpdir(), 'react-tla-libraries-'));

function tla(value) {
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'string' || Number.isSafeInteger(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
  return `[${Object.entries(value).map(([key, entry]) => `${key} |-> ${tla(entry)}`).join(', ')}]`;
}

function check(base, rows) {
  const name = base + 'Trace';
  const file = join(scratch, 'LibraryReplay.tla');
  const config = join(scratch, 'LibraryReplay.cfg');
  writeFileSync(file, `---- MODULE LibraryReplay ----\nEXTENDS ${name}\nWitness == ${tla(rows)}\n====\n`);
  writeFileSync(config, readFileSync(join(library, name + '.trace.cfg')));
  return checkModule(file, config, scratch, 1, moduleLibraries(tree, modules, file));
}

const plans = [
  ['selectors', 'SelectorStore', /Invariant ReplaySelectors is violated/, rows => {
    rows.find(row => row.kind === 'drained').selected = [0, 0];
  }],
  ['router', 'CacheRouter', /Invariant ReplayRouter is violated/, rows => {
    const index = rows.findIndex(row => row.kind === 'settle' && row.route === 3);
    rows.splice(index + 1, 1);
  }],
];

try {
  for (const [pattern, base, violation, forge] of plans) {
    let witness;
    for (const mode of ['development', 'production']) {
      for (const host of ['mutation', 'persistence']) {
        const orders = pattern === 'router' ? ['obsolete-first', 'latest-first'] : ['batched'];
        for (const order of orders) {
          const rows = JSON.parse(execFileSync(process.execPath, [join(library, 'replay.mjs'), mode, host, pattern, order],
            { encoding: 'utf8' }));
          const result = check(base, rows);
          assert.equal(result.status, 0, result.output);
          console.log(`PASS ${base} ${mode} ${host} ${order}: ${rows.length} observations`);
          witness ??= rows;
        }
      }
    }
    forge(witness);
    const failed = check(base, witness);
    assert.equal(failed.status, 12, failed.output);
    assert.match(failed.output, violation);
    console.log(`PASS ${base} rejects altered observations`);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
