import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayJsonSync, withScratch } from '../../../kit/host-replay.mjs';
import { checkModule } from '../../../scripts/checker.mjs';
import { moduleIndex, moduleLibraries } from '../../../scripts/specs.mjs';
import { checkPublicBoundary, library, tree } from '../../../public/public-contracts.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
export const builtReactStampMessage = 'Run pnpm build react for the current pin';

export function hasBuiltReactStamp(repoRoot = root) {
  const dir = typeof repoRoot === 'string' ? repoRoot : fileURLToPath(repoRoot);
  const pin = readFileSync(join(dir, 'react.sha'), 'utf8');
  let built;
  try {
    built = readFileSync(join(dir, '.react/built.sha'), 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
  return pin.trim().length > 0 && built === pin;
}

export function requireBuiltReactStamp(repoRoot = root) {
  if (!hasBuiltReactStamp(repoRoot)) {
    console.error(builtReactStampMessage);
    process.exit(1);
  }
}

function run() {
  requireBuiltReactStamp();
  const boundary = checkPublicBoundary();
  console.log(`PASS public boundary: ${boundary.modules} library modules, ${boundary.assumptions.join(', ')}`);
  const modules = moduleIndex(tree);

  function tla(value) {
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
    if (typeof value === 'string' || Number.isSafeInteger(value)) return JSON.stringify(value);
    if (Array.isArray(value)) return `<<${value.map(tla).join(', ')}>>`;
    return `[${Object.entries(value).map(([key, entry]) => `${key} |-> ${tla(entry)}`).join(', ')}]`;
  }

  function check(base, rows, directory) {
    const name = base + 'Trace';
    const file = join(directory, 'LibraryReplay.tla');
    const config = join(directory, 'LibraryReplay.cfg');
    writeFileSync(file, `---- MODULE LibraryReplay ----\nEXTENDS ${name}\nWitness == ${tla(rows)}\n====\n`);
    writeFileSync(config, readFileSync(join(library, name + '.trace.cfg')));
    return checkModule(file, config, directory, 1, moduleLibraries(tree, modules, file));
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
        rows.splice(0, rows.length,
          { kind: 'navigate', route: 2 },
          { kind: 'settle', route: 2 },
          { kind: 'frame', screen: { view: 'content', route: 2, value: 12, pending: false } });
      },
    }],
  ];

  withScratch('react-tla-libraries-', scratch => {
    for (const [pattern, base, invariant, controls] of plans) {
      let witness;
      for (const mode of ['development', 'production']) {
        for (const host of ['mutation', 'persistence']) {
          const orders = pattern === 'router' ? ['obsolete-first', 'latest-first'] : ['batched'];
          for (const order of orders) {
            const rows = replayJsonSync(join(library, 'replay.mjs'), [mode, host, pattern, order]);
            const result = check(base, rows, scratch);
            assert.equal(result.status, 0, result.output);
            console.log(`PASS ${base} ${mode} ${host} ${order}: ${rows.length} observations`);
            witness ??= rows;
          }
        }
      }
      for (const [description, forge] of Object.entries(controls)) {
        const altered = structuredClone(witness);
        forge(altered);
        const failed = check(base, altered, scratch);
        assert.equal(failed.status, 12, failed.output);
        assert.ok(failed.output.includes(`Invariant ${invariant} is violated`), failed.output);
        console.log(`PASS ${base} rejects ${description}`);
        if (description === 'navigation before mount') {
          const mutant = mkdtempSync(join(scratch, 'early-navigation-'));
          const source = readFileSync(join(library, 'CacheRouter.tla'), 'utf8');
          const guard = 'Navigate(route) ==\n  /\\ screen.view = "content"';
          assert.equal(source.split(guard).length, 2);
          writeFileSync(join(mutant, 'CacheRouter.tla'), source.replace(guard, 'Navigate(route) =='));
          writeFileSync(join(mutant, 'CacheRouterTrace.tla'), readFileSync(join(library, 'CacheRouterTrace.tla')));
          const accepted = check(base, altered, mutant);
          assert.equal(accepted.status, 0, accepted.output);
          console.log('PASS premature reveal is reachable with the navigation guard removed');
        }
      }
    }
  });
}

function isMain() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) {
  run();
}
