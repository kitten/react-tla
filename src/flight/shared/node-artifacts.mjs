import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { compileFunction } from 'node:vm';

export const sha256 = data => createHash('sha256').update(data).digest('hex');

export const flightFileHash = file => sha256(readFileSync(file));
export const readFlightPin = () => readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();

export function assertFlightStamps(pin, files, directory) {
  for (const file of files) {
    const path = directory === undefined ? file : join(directory, file);
    assert.equal(readFileSync(path, 'utf8').trim(), pin);
  }
}

// The default resolves from the caller in harness/flight/, while an explicit entry selects replay artifacts.
export function harnessFlightRequire(target, caller, pinEntry = new URL(
  '../../.react/source/build/node_modules/react/package.json', caller)) {
  return createRequire(target === 'pin' ? pinEntry : caller);
}

export function loadHarnessReact(target, require) {
  const React = require('react');
  if (target === 'release') assert.equal(React.version, '19.3.1');
  return React;
}

export function wireBundleHashes(load, compare = (a, b) => a.file.localeCompare(b.file)) {
  return Object.keys(load.cache).flatMap(path => {
    const match = path.match(/\/node_modules\/((?:react(?:-dom|-server-dom-webpack)?|scheduler)\/.*\.js)$/);
    return match ? [{ file: match[1], sha256: flightFileHash(path) }] : [];
  }).sort(compare);
}

export function webpackBundleEntries(load) {
  return Object.keys(load.cache).filter(file => /\/react-server-dom-webpack\//.test(file))
    .map(file => [file.split('/react-server-dom-webpack/').at(-1), flightFileHash(file)]);
}

export function flightVersions(load, packages) {
  return Object.fromEntries(packages.map(pkg => [pkg, load(pkg + '/package.json').version]));
}

export function checkHarnessVersions(load, target, pin, stamps, tooling = load) {
  const expected = {
    react: '19.3.1', 'react-dom': '19.3.1', 'react-server-dom-webpack': '19.3.1',
    'react-reconciler': '0.34.0', scheduler: '0.28.0',
  };
  // An installed replay loads React and Flight from the application. The
  // reconciler and scheduler are pinned dependencies of the harness itself.
  const versions = {
    ...flightVersions(load, ['react', 'react-dom', 'react-server-dom-webpack']),
    ...flightVersions(tooling, ['react-reconciler', 'scheduler']),
  };
  if (target === 'pin') {
    assertFlightStamps(pin, stamps.map(stamp => new URL('../../../.react/' + stamp, import.meta.url)));
  } else {
    assert.deepEqual(versions, expected);
  }
  return versions;
}

export function uniqueFlightBundle(files, name, mode, message = name) {
  const matches = files.filter(file => file.endsWith(`/cjs/${name}.${mode}.js`));
  assert.equal(matches.length, 1, message);
  return matches[0];
}

export function checkTerminalBuild(target, versions, source, pin) {
  if (target === 'pin') {
    // The package owns the pin. An external artifacts directory supplies
    // the matching build stamps and source revision, even through a symlink.
    assert.equal(readFlightPin(), pin);
    assertFlightStamps(pin, ['../built.sha', '../flight.sha'].map(path => new URL(path, source)));
    assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: source, encoding: 'utf8' }).trim(), pin);
  } else {
    assert.deepEqual(Object.values(versions), ['19.3.1', '19.3.1', '19.3.1']);
  }
}

export function terminalBundleHashes(load, target, build, mode) {
  return Object.fromEntries(Object.keys(load.cache).filter(path =>
    /\/cjs\/(react|react-dom|react-server-dom-webpack)[^/]*\.(development|production)\.js$/.test(path)
  ).map(path => {
    if (target === 'pin') assert(realpathSync(path).startsWith(realpathSync(build) + sep), path);
    assert(path.endsWith('.' + mode + '.js'), path);
    return [basename(path), flightFileHash(path)];
  }));
}

export function loadHarnessPair(target, require) {
  const React = require('react');
  const flightVersion = require('react-server-dom-webpack/package.json').version;
  if (target === 'release') {
    assert.equal(React.version, '19.3.1');
    assert.equal(flightVersion, '19.3.1');
  }
  const { renderToPipeableStream } = require('react-server-dom-webpack/server.node');
  const { createFromNodeStream } = require('react-server-dom-webpack/client.node');
  return { React, flightVersion, renderToPipeableStream, createFromNodeStream };
}

export function flightNodePairHashes(load, mode) {
  const bundles = Object.keys(load.cache)
    .filter(file => /[/]cjs[/]react-server-dom-webpack-(server|client)\.node\./.test(file))
    .sort().map(file => ({ name: basename(file), sha256: flightFileHash(file) }));
  assert.deepEqual(bundles.map(bundle => bundle.name), [
    `react-server-dom-webpack-client.node.${mode}.js`,
    `react-server-dom-webpack-server.node.${mode}.js`,
  ]);
  return bundles;
}

export function reactAndFlightHashes(load) {
  return Object.keys(load.cache)
    .filter(path => /\/(react|react-server-dom-webpack)\//.test(path)).sort()
    .map(path => ({ name: path.match(/\/(react|react-server-dom-webpack)\/.*$/)[0].slice(1),
      sha256: flightFileHash(path) }));
}

export function assertFlightHead(pin, source, timeout) {
  assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8', timeout }).trim(), pin);
}

export function flightBundlePath(load, pkg, name, mode) {
  return join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.' + mode + '.js');
}

export function cachedFlightHash(load, suffix, name) {
  const file = Object.keys(load.cache).find(path => path.endsWith(suffix));
  assert(file, name);
  return { name, sha256: flightFileHash(file) };
}

// Source probes supply their stamp policy and keep their mode and bundle checks.
export function openPinnedFlightNode(artifacts, {
  source = resolve(artifacts, 'source'),
  stamps = ['built.sha', 'flight.sha'],
  gitTimeout,
} = {}) {
  const pin = readFlightPin();
  assertFlightStamps(pin, stamps, artifacts);
  assertFlightHead(pin, source, gitTimeout);
  return { pin, load: createRequire(resolve(source, 'build/node_modules/react/package.json')) };
}

export function requireFlightNodeEntry(require, packages, role) {
  const name = 'react-server-dom-webpack/' + role + '.node';
  assert(require.resolve(name).startsWith(packages + '/'));
  return require(name);
}

export function flightProductionNodeBundlePath(load, role) {
  const entry = load.resolve('react-server-dom-webpack/' + role + '.node');
  return join(dirname(entry), 'cjs', 'react-server-dom-webpack-' + role + '.node.production.js');
}

export function compileFlightNodeProbe(filename, source, observe) {
  const module = { exports: {} };
  compileFunction(source, ['exports', 'require', 'module', 'observe'], { filename })(
    module.exports, createRequire(filename), module, observe);
  return module.exports;
}

export function compileFlightNodeServer(file, imports = {}) {
  const require = createRequire(file);
  const module = { exports: {} };
  compileFunction(readFileSync(file, 'utf8'), ['exports', 'require', 'module', '__filename', '__dirname'],
    { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
    module, file, dirname(file));
  return module.exports;
}

export function loadProductionFlightBundles(load) {
  const bundle = (pkg, name) => flightBundlePath(load, pkg, name, 'production');
  const pkg = 'react-server-dom-webpack';
  const serverFile = bundle(pkg, pkg + '-server.node');
  const clientFile = bundle(pkg, pkg + '-client.node');
  const react = compileFlightNodeServer(bundle('react', 'react.react-server'));
  const reactDOM = compileFlightNodeServer(bundle('react-dom', 'react-dom.react-server'), { react });
  const { renderToPipeableStream } = compileFlightNodeServer(serverFile, { react, 'react-dom': reactDOM });
  const { createFromNodeStream } = load(pkg + '/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  return { serverFile, clientFile, renderToPipeableStream, createFromNodeStream, manifest };
}

export function assertPinnedFlightManifest(manifest, pin, checkout) {
  assert.equal(manifest.pin, pin);
  assert.equal(manifest.node, process.version);
  assert.equal(manifest.platform, process.platform);
  assert.equal(manifest.arch, process.arch);
  assert.deepEqual(readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)),
    readFileSync(join(checkout, 'pnpm-lock.yaml')));
}

export function assertProductionDigest(load, root, entry, hash) {
  const file = entry.includes('/') ? load.resolve(entry)
    : uniqueFlightBundle(Object.keys(load.cache), entry, 'production');
  assert(file.startsWith(root), file);
  assert.equal(flightFileHash(file), hash, entry);
}

export function loadFlightNodeArtifacts(target, artifactCheckout) {
  assert(['development', 'production'].includes(process.env.NODE_ENV));
  assert(process.execArgv.includes('--conditions=react-server'));

  const checkout = realpathSync(artifactCheckout);
  const pin = readFlightPin();
  assert.deepEqual(readFileSync(join(checkout, 'pnpm-lock.yaml')),
    readFileSync(new URL('../../../pnpm-lock.yaml', import.meta.url)));
  const source = join(checkout, '.react/source');
  const bundleRoot = target === 'pin'
    ? realpathSync(join(source, 'build/node_modules'))
    : realpathSync(join(checkout, 'node_modules/.pnpm'));
  if (target === 'pin') {
    assertFlightHead(pin, source);
    assertFlightStamps(pin, ['built.sha', 'flight.sha'], join(checkout, '.react'));
  }
  const load = createRequire(target === 'pin'
    ? join(bundleRoot, 'resolver.cjs')
    : join(checkout, 'harness/package.json'));
  const binding = 'react-server-dom-webpack';
  const versions = Object.fromEntries([binding, 'react', 'react-dom'].map(pkg => {
    const path = load.resolve(pkg + '/package.json');
    assert(path.startsWith(bundleRoot + '/'), path);
    return [pkg, load(path).version];
  }));
  if (target === 'release') assert(Object.values(versions).every(version => version === '19.3.1'));

  const server = load(binding + '/server.node');
  const client = load(binding + '/client.node');
  const artifacts = ['react.react-server', 'react-dom.react-server',
    binding + '-server.node', binding + '-client.node'].map(name => {
    const file = uniqueFlightBundle(Object.keys(load.cache), name, process.env.NODE_ENV);
    assert(file.startsWith(bundleRoot + '/'), file);
    return { name, sha256: flightFileHash(file) };
  });
  return { server, client, pin, versions, artifacts };
}
