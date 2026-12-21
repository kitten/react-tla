import Module, { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { instrument } from '../probes/transform.mjs';

const root = new URL('../../', import.meta.url);
const requireHarness = createRequire(new URL('../package.json', import.meta.url));
const requirePackage = createRequire(new URL('../../package.json', import.meta.url));
const { dependencies, peerDependencies } = requireHarness('./package.json');

export function resolveReleaseRequire() {
  try {
    requireHarness.resolve('react/package.json');
    return requireHarness;
  } catch (error) {
    if (error?.code !== 'MODULE_NOT_FOUND') throw error;
    return requirePackage;
  }
}

export const builtReactStampMessage = 'Source checkout only · Run pnpm build react for the current pin';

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

export const release = Object.fromEntries(
  ['react', 'react-reconciler', 'scheduler'].map((name) => [name, peerDependencies[name] ?? dependencies[name]]),
);

export function loadReact(source, mode, hostConfig, {
  instrumentMain = true, keyedChildren = false, bind = (factory, config) => factory(config),
} = {}) {
  const build = new URL('.react/source/build/node_modules/', root);
  const main = source === 'main';
  if (main && !hasBuiltReactStamp(root)) {
    throw new Error(builtReactStampMessage);
  }
  const requireRelease = main ? null : resolveReleaseRequire();
  if (!main) {
    for (const [name, expected] of Object.entries(release)) {
      const { version } = requireRelease(`${name}/package.json`);
      if (version !== expected) throw new Error(`Expected ${name}@${expected}, resolved ${version}`);
    }
  }
  const require = main ? createRequire(new URL('react/package.json', build)) : requireRelease;
  const resolve = (id) => main ? fileURLToPath(new URL(id, build)) : require.resolve(id);
  const react = require(main ? resolve('react/index.js') : 'react');
  const mock = resolve(main ? 'scheduler/unstable_mock.js' : 'scheduler/unstable_mock');
  const scheduler = require(mock);
  const constants = require(main ? resolve('react-reconciler/constants.js') : 'react-reconciler/constants');
  const originalResolve = Module._resolveFilename;
  Module._resolveFilename = function (id, ...args) {
    if (id === 'scheduler') return mock;
    return originalResolve.call(this, id, ...args);
  };
  try {
    let factory;
    if (main && instrumentMain) {
      const filename = resolve(`react-reconciler/cjs/react-reconciler.${mode}.js`);
      const bundle = new Module(filename);
      bundle.filename = filename;
      bundle.paths = Module._nodeModulePaths(dirname(filename));
      bundle._compile(instrument(readFileSync(process.env.RTLA_MUTATED_BUNDLE || filename, 'utf8'), { keyedChildren }), filename);
      factory = bundle.exports;
    } else {
      factory = require(main ? resolve('react-reconciler/index.js') : 'react-reconciler');
    }
    return { react, scheduler, constants, reconciler: bind(factory, hostConfig(react, constants)) };
  } finally {
    Module._resolveFilename = originalResolve;
  }
}
