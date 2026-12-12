import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pin } from './inventory.mjs';

const root = new URL('../../../', import.meta.url);
const checkout = fileURLToPath(new URL('.react/source/', root));
const git = args => execFileSync('git', args, { cwd: checkout, encoding: 'utf8' });
const source = path => git(['show', `${pin}:${path}`]);

// The two product workspaces are declared by the pinned root and compiler
// manifests. Fixtures and build-script manifests are outside those workspaces.
export function packageInventory() {
  assert.deepEqual(JSON.parse(source('package.json')).workspaces, ['packages/*']);
  assert.deepEqual(JSON.parse(source('compiler/package.json')).workspaces.packages, ['packages/*']);
  const files = git(['ls-tree', '-r', '--name-only', pin, 'packages', 'compiler/packages']).trim().split('\n');
  const workspaceManifests = files.filter(path => /^(?:compiler\/)?packages\/[^/]+\/package\.json$/.test(path));
  const rollup = source('scripts/rollup/bundles.js');
  const declarations = [...rollup.matchAll(/^\s*entry:\s*'([^']+)'/gm)];
  assert.ok(declarations.length, 'Pinned Rollup entry inventory is empty');
  assert.equal(declarations.length, [...rollup.matchAll(/^\s*entry:/gm)].length, 'Unparsed Rollup entry');
  const entries = [...new Set(declarations.map(([, entry]) => entry))].sort();
  const packages = workspaceManifests.map(path => {
    const dir = path.slice(0, -'/package.json'.length);
    const manifest = JSON.parse(source(path));
    const packageDir = dir.split('/').at(-1);
    const wrappers = /^(?:npm\/(?:[^/]+\/)*|shim\/)?[^/]+\.[cm]?[jt]sx?$/;
    const sourceEntries = files.filter(file => file.startsWith(dir + '/')
      && wrappers.test(file.slice(dir.length + 1))
      && !/\.(?:test|config)\.[cm]?[jt]sx?$/.test(file));
    return {
      dir, name: manifest.name, private: manifest.private === true,
      main: manifest.main ?? null, module: manifest.module ?? null,
      types: manifest.types ?? manifest.typings ?? null,
      browser: manifest.browser ?? null, bin: manifest.bin ?? null,
      exports: manifest.exports ?? null, files: manifest.files ?? null,
      sourceEntries, rollupEntries: dir.startsWith('packages/')
        ? entries.filter(entry => entry === packageDir || entry.startsWith(packageDir + '/')) : [],
    };
  });
  const owned = new Set(packages.flatMap(pkg => pkg.rollupEntries));
  assert.deepEqual(entries.filter(entry => !owned.has(entry)), [], 'Unowned pinned Rollup entries');
  return { pin, packages };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(packageInventory(), null, 2));
}
