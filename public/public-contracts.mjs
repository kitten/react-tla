import assert from 'node:assert/strict';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { filesUnder, moduleImports, moduleIndex, read } from '../scripts/specs.mjs';

export const publicRoot = fileURLToPath(new URL('.', import.meta.url));
export const library = fileURLToPath(new URL('../tree/l5/library-contracts/', import.meta.url));
export const tree = fileURLToPath(new URL('../tree/', import.meta.url));
export const contracts = Object.freeze({
  ExternalStoreContract: Object.freeze(['../public/contracts', Object.freeze(['Request', 'Reads'])]),
  SuspenseContract: Object.freeze(['../public/contracts', Object.freeze(['Content', 'ShowContent'])]),
  TransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Pending'])]),
  SuspenseTransitionsContract: Object.freeze(['../public/contracts', Object.freeze(['Allows', 'Frame'])]),
  UpdateQueueContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Submit', 'Publish', 'Calculate', 'AcknowledgeNoops', 'Behavior'])]),
  StrictModeContract: Object.freeze(['../public/contracts', Object.freeze(['Event', 'Allows', 'Ordered', 'Offer'])]),
  RenderCommitContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Event', 'Begin', 'Mutation', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
  ReconcilerContract: Object.freeze(['../public/contracts', Object.freeze(['Init', 'Request', 'Publication', 'Layout', 'Passive', 'Paint', 'Behavior'])]),
});
const standard = new Set(['Naturals', 'Integers', 'Sequences', 'FiniteSets']);

export function checkPublicBoundary(target = library) {
  const index = moduleIndex(tree);
  const files = Array.isArray(target)
    ? target
    : filesUnder(target).filter(file => file.endsWith('.tla'));
  const local = new Map();
  for (const file of files) {
    const name = basename(file, '.tla');
    assert.ok(!local.has(name), `Duplicate local module: ${name}`);
    assert.ok(!Object.hasOwn(contracts, name), `Local module shadows public contract: ${name}`);
    local.set(name, file);
  }
  const seen = new Set();

  function check(name) {
    if (standard.has(name) || seen.has(name)) return;
    seen.add(name);
    assert.ok(local.has(name) || Object.hasOwn(contracts, name), `Non-public dependency: ${name}`);
    let source;
    if (local.has(name)) {
      const file = resolve(local.get(name));
      const directory = relative(tree, dirname(file));
      if (directory === '' || (directory !== '..' && !directory.startsWith('..' + sep) && !isAbsolute(directory))) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      } else if (dirname(file).startsWith(resolve(publicRoot) + sep) || dirname(file) === resolve(publicRoot)) {
        assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      }
      source = read(file);
    } else {
      const directory = contracts[name][0];
      assert.deepEqual(index.get(name), [directory], `Ambiguous or moved module: ${name}`);
      source = read(resolve(tree, directory, name + '.tla'));
    }
    for (const dependency of moduleImports(source)) check(dependency);
    if (!local.has(name)) return;

    const definitions = source.replace(/\(\*[\s\S]*?\*\)/g, ' ').replace(/\\\*[^\n]*/g, ' ');
    const vocabulary = definitions.replace(/\b(\w+)[ \t]*==\s*INSTANCE\s+ReconcilerContract\b/g, '$1 == INSTANCE ');
    assert.doesNotMatch(vocabulary, /\b(?:fibers?\w*|\w*Lanes?|reconciler\w*|workInProgress\w*|effectLists?|alternates?|hostConfig)\b/i,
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
