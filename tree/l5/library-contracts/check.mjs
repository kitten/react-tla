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
  ['selectors', 'SelectorStore', 'ReplaySelectors', {
    'stale selector drain': rows => {
      rows.find(row => row.kind === 'drained').selected = [0, 0];
    },
    'stale repeated selector frame': rows => {
      const index = rows.findIndex(row => row.kind === 'write');
      rows.splice(index + 1, 0, structuredClone(rows[0]));
    },
  }],
  ['router', 'CacheRouter', 'ReplayRouter', {
    'missing route reveal': rows => {
      const index = rows.findIndex(row => row.kind === 'settle' && row.route === 3);
      rows.splice(index + 1, 1);
    },
    'navigation before mount': rows => {
      rows.unshift({ kind: 'navigate', route: 2 });
    },
  }],
];

try {
  for (const [pattern, base, invariant, controls] of plans) {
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
    for (const [description, forge] of Object.entries(controls)) {
      const altered = structuredClone(witness);
      forge(altered);
      const failed = check(base, altered);
      assert.equal(failed.status, 12, failed.output);
      assert.ok(failed.output.includes(`Invariant ${invariant} is violated`), failed.output);
      console.log(`PASS ${base} rejects ${description}`);
    }
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
