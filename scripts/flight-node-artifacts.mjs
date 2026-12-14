import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';

export const sha256 = data => createHash('sha256').update(data).digest('hex');

export function openPinnedFlightNode(artifacts, {
  source = resolve(artifacts, 'source'),
  stamps = ['built.sha', 'flight.sha'],
  gitTimeout,
} = {}) {
  const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
  for (const stamp of stamps) {
    assert.equal(readFileSync(join(artifacts, stamp), 'utf8').trim(), pin);
  }
  assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], {
    encoding: 'utf8', timeout: gitTimeout,
  }).trim(), pin);
  return { pin, load: createRequire(resolve(source, 'build/node_modules/react/package.json')) };
}

export function requireFlightNodeEntry(require, packages, role) {
  const name = 'react-server-dom-webpack/' + role + '.node';
  assert(require.resolve(name).startsWith(packages + '/'));
  return require(name);
}

export function loadFlightNodeArtifacts(target, artifactCheckout) {
  assert(['development', 'production'].includes(process.env.NODE_ENV));
  assert(process.execArgv.includes('--conditions=react-server'));

  const checkout = realpathSync(artifactCheckout);
  const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
  assert.deepEqual(readFileSync(join(checkout, 'pnpm-lock.yaml')),
    readFileSync(new URL('../pnpm-lock.yaml', import.meta.url)));
  const source = join(checkout, '.react/source');
  const bundleRoot = target === 'pin'
    ? realpathSync(join(source, 'build/node_modules'))
    : realpathSync(join(checkout, 'node_modules/.pnpm'));
  if (target === 'pin') {
    assert.equal(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
    for (const stamp of ['built.sha', 'flight.sha']) {
      assert.equal(readFileSync(join(checkout, '.react', stamp), 'utf8').trim(), pin);
    }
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
    const suffix = `/cjs/${name}.${process.env.NODE_ENV}.js`;
    const files = Object.keys(load.cache).filter(path => path.endsWith(suffix));
    assert.equal(files.length, 1, name);
    assert(files[0].startsWith(bundleRoot + '/'), files[0]);
    return { name, sha256: sha256(readFileSync(files[0])) };
  });
  return { server, client, pin, versions, artifacts };
}
