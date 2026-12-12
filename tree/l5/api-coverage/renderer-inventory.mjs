import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {packageSource, pin, sourceNames} from './inventory.mjs';

const root = new URL('../../../', import.meta.url);
const modes = ['development', 'production'];
const sorted = items => [...new Set(items)].sort();

function inspectBuilt(built, id, entry, mode, server = false) {
  return JSON.parse(execFileSync(process.execPath, [
    ...(server ? ['--conditions=react-server'] : []), '-e', `
const [directory, id, entry] = process.argv.slice(1);
const path = require('node:path');
const req = require('node:module').createRequire(path.join(directory, 'probe.cjs'));
const absolute = path.join(directory, entry);
if (req.resolve(id.startsWith('.') ? absolute : id) !== absolute) throw Error(id + ' resolved at unexpected path');
const value = req(id.startsWith('.') ? absolute : id);
const names = target => Object.getOwnPropertyNames(target).sort();
console.log(JSON.stringify(typeof value === 'function'
  ? {entry: names(value).filter(name => !['length', 'name', 'prototype'].includes(name)), factory: names(value({}))}
  : names(value)));`,
    built, id, entry,
  ], {env: {...process.env, NODE_OPTIONS: '', NODE_ENV: mode}, encoding: 'utf8'}));
}

const domSource = file => sourceNames(file, 'react-dom');
const domFiles = ['node', 'browser', 'edge', 'bun'];
const forModes = probe => Object.fromEntries(modes.map(mode => [mode, probe(mode)]));

export function rendererInventory() {
  for (const name of ['built', 'dom', 'fizz', 'flight']) {
    if (readFileSync(new URL(`.react/${name}.sha`, root), 'utf8').trim() !== pin) {
      throw Error(`React ${name} build stamp differs from ${pin}`);
    }
  }
  const built = realpathSync(new URL('.react/source/build/node_modules/', root));
  const conditions = JSON.parse(packageSource('react-dom', 'package.json')).exports;
  const serverWrappers = Object.fromEntries(domFiles.map(target => {
    const path = `server.${target}.js`;
    const names = sorted([...packageSource('react-dom', 'npm/' + path).matchAll(/^exports\.(\w+)\s*=/gm)]
      .map(([, name]) => name));
    if (JSON.stringify(names) !== JSON.stringify(domSource(path))) throw Error(`Server wrapper/source mismatch in ${path}`);
    return [target, names];
  }));
  const observed = {
    pin,
    'react-dom': {
      conditions: conditions['.'],
      source: domSource('index.js'),
      fbSource: domSource('src/ReactDOMFB.js'),
      serverSource: domSource('src/ReactDOMReactServer.js'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-dom', 'react-dom/index.js', mode)),
      serverCommonJS: forModes(mode => inspectBuilt(built, 'react-dom', 'react-dom/react-dom.react-server.js', mode, true)),
    },
    'react-dom/client': {
      conditions: conditions['./client'],
      source: domSource('client.js'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-dom/client', 'react-dom/client.js', mode)),
      serverRejection: packageSource('react-dom', 'npm/client.react-server.js').match(/throw new Error\(\s*'([^']+)'/)[1],
    },
    'react-dom/server': {
      conditions: conditions['./server'],
      source: domSource('server.js'),
      wrappers: serverWrappers,
      // The pinned build fixture provides the modern Node bundle. The
      // package wrapper also needs a separately built legacy SSR bundle.
      modernNode: forModes(mode => inspectBuilt(built, './modern-node',
        `react-dom/cjs/react-dom-server.node.${mode}.js`, mode)),
      serverRejection: packageSource('react-dom', 'npm/server.react-server.js').match(/throw new Error\(\s*'([^']+)'/)[1],
    },
    'react-reconciler': {
      source: sourceNames('index.js', 'react-reconciler'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-reconciler', 'react-reconciler/index.js', mode)),
    },
  };
  for (const mode of modes) {
    const dom = observed['react-dom'];
    const client = observed['react-dom/client'];
    const reconciler = observed['react-reconciler'];
    assert.deepEqual(dom.commonJS[mode], dom.source, `React DOM ${mode} exports`);
    assert.deepEqual(dom.serverCommonJS[mode], dom.serverSource, `React DOM ${mode} server exports`);
    assert.deepEqual(client.commonJS[mode], client.source, `React DOM client ${mode} exports`);
    assert.deepEqual(reconciler.commonJS[mode].factory, reconciler.source, `Reconciler ${mode} factory exports`);
  }
  return observed;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(rendererInventory(), null, 2));
}
