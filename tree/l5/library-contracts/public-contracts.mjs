import assert from 'node:assert/strict';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesUnder, moduleImports, moduleIndex, read } from '../../../scripts/specs.mjs';

export const library = fileURLToPath(new URL('.', import.meta.url));
export const tree = fileURLToPath(new URL('../../', import.meta.url));
const contracts = {
  ExternalStoreContract: ['l0/external-store', ['Request', 'Reads']],
  SuspenseContract: ['l0/suspense', ['Content', 'ShowContent']],
  TransitionsContract: ['l0/transitions', ['Pending', 'Scope']],
  SuspenseTransitionsContract: ['l1/suspense-transitions', ['Allows', 'Frame']],
};
const standard = new Set(['Naturals', 'Integers', 'Sequences']);

export function checkPublicBoundary() {
  const index = moduleIndex(tree);
  const local = new Map(filesUnder(library).filter(file => file.endsWith('.tla'))
    .map(file => [basename(file, '.tla'), file]));
  const seen = new Set();

  function check(name) {
    if (standard.has(name) || seen.has(name)) return;
    seen.add(name);
    assert.ok(local.has(name) || Object.hasOwn(contracts, name), `Non-public dependency: ${name}`);
    const directory = local.has(name) ? relative(tree, dirname(local.get(name))) : contracts[name][0];
    assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
    const source = read(join(tree, directory, name + '.tla'));
    for (const dependency of moduleImports(source)) check(dependency);
    if (!local.has(name)) return;

    const definitions = source.replace(/\(\*[\s\S]*?\*\)/g, ' ').replace(/\\\*[^\n]*/g, ' ');
    assert.doesNotMatch(definitions, /\b(?:fibers?\w*|\w*Lanes?|reconciler\w*|workInProgress\w*|effectLists?|alternates?|hostConfig)\b/i,
      `Internal vocabulary in ${name}`);
    for (const [, alias, contract] of definitions.matchAll(/\b(\w+)[ \t]*==\s*INSTANCE\s+(\w+)/g)) {
      assert.ok(Object.hasOwn(contracts, contract), `Unexpected instance target: ${contract}`);
      for (const [, operator] of definitions.matchAll(new RegExp(`\\b${alias}!(\\w+)`, 'g'))) {
        assert.ok(contracts[contract][1].includes(operator), `Non-public relation: ${contract}!${operator}`);
      }
    }
    const withoutNamedInstances = definitions.replace(/\b\w+[ \t]*==\s*INSTANCE\s+\w+/g, '');
    for (const imported of moduleImports(withoutNamedInstances)) {
      assert.ok(!Object.hasOwn(contracts, imported), `Use a named public instance: ${imported}`);
    }
  }
  for (const name of local.keys()) check(name);
  return { modules: local.size, assumptions: [...seen].filter(name => Object.hasOwn(contracts, name)).sort() };
}
