import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { setImmediate } from 'node:timers/promises';
import { compileFunction } from 'node:vm';

export function loadProductionFlight(artifacts, probes) {
  assert.equal(process.env.NODE_ENV, 'production');
  return loadPinnedFlight(artifacts, probes);
}

export function loadPinnedFlight(artifacts, probes) {
  const mode = process.env.NODE_ENV;
  assert(['production', 'development'].includes(mode));
  if (probes) assert.equal(mode, 'production');
  const pin = readFileSync(new URL('../react.sha', import.meta.url), 'utf8').trim();
  for (const stamp of ['built', 'flight']) {
    assert.equal(readFileSync(resolve(artifacts, stamp + '.sha'), 'utf8').trim(), pin);
  }
  const repo = resolve(artifacts, 'source');
  assert.equal(execFileSync('git', ['-C', repo, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin);
  const load = createRequire(resolve(repo, 'build/node_modules'));
  function bundle(pkg, name, imports = {}, instrument, observe) {
    const file = join(dirname(load.resolve(pkg + '/package.json')), 'cjs', name + '.' + mode + '.js');
    const require = createRequire(file);
    const module = { exports: {} };
    const body = readFileSync(file, 'utf8');
    compileFunction(instrument ? instrument(body) : body,
      ['exports', 'require', 'module', '__filename', '__dirname', 'observe'],
      { filename: file })(module.exports, id => Object.hasOwn(imports, id) ? imports[id] : require(id),
      module, file, dirname(file), observe);
    return module.exports;
  }
  const react = bundle('react', 'react.react-server');
  const reactDOM = bundle('react-dom', 'react-dom.react-server', { react });
  const { renderToPipeableStream } = bundle('react-server-dom-webpack',
    'react-server-dom-webpack-server.node', { react, 'react-dom': reactDOM }, probes?.server, probes?.serverObserver);
  const { createFromNodeStream } = probes
    ? bundle('react-server-dom-webpack', 'react-server-dom-webpack-client.node',
      {}, probes.client, probes.clientObserver)
    : load('react-server-dom-webpack/client.node');
  const manifest = { moduleMap: {}, serverModuleMap: null, moduleLoading: null };
  return { react, renderToPipeableStream, createFromNodeStream, manifest };
}

// The bounded alphabet is ordinary model lines, X, x, C, and 'o' (Uint8Array).
// An entire logical row may contain '\n' and ':' in its binary payload.
export function rows(bytes) {
  const out = [];
  for (let start = 0; start < bytes.length;) {
    const colon = bytes.indexOf(58, start);
    if (colon < 0) break;
    const id = Number.parseInt(bytes.toString('ascii', start, colon), 16);
    assert(Number.isSafeInteger(id));
    const binary = bytes[colon + 1] === 111;
    const sep = bytes.indexOf(binary ? 44 : 10, colon + 1);
    if (sep < 0) break;
    const end = sep + 1 + (binary ? Number.parseInt(bytes.toString('ascii', colon + 2, sep), 16) : 0);
    if (end > bytes.length) break;
    out.push({ id, binary, bytes: bytes.subarray(start, end),
      payload: binary ? bytes.subarray(sep + 1, end) : bytes.toString('utf8', colon + 1, sep) });
    start = end;
  }
  return out;
}

export async function until(ready, label) {
  const deadline = performance.now() + 1500;
  while (!ready()) {
    assert(performance.now() < deadline, label);
    await setImmediate();
  }
}
