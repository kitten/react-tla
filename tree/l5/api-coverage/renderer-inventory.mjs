import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {packageSource, pin, sourceNames} from './inventory.mjs';

const root = new URL('../../../', import.meta.url);
const modes = ['development', 'production'];
const sorted = items => [...new Set(items)].sort();

function inspectBuilt(built, id, entry, mode, {server = false, allowMissing = false, rejection = ''} = {}) {
  return JSON.parse(execFileSync(process.execPath, [
    ...(server ? ['--conditions=react-server'] : []), '-e', `
const [directory, id, entry, allowMissing, rejection] = process.argv.slice(1);
const path = require('node:path');
const req = require('node:module').createRequire(path.join(directory, 'probe.cjs'));
const absolute = path.join(directory, entry);
const target = id.startsWith('.') ? absolute : id;
let value;
try {
  if (req.resolve(target) !== absolute) throw Error(id + ' resolved at unexpected path');
  value = req(target);
} catch (error) {
  if (rejection && error.message === rejection) {
    console.log(JSON.stringify({rejected: rejection}));
    process.exit(0);
  }
  if (allowMissing !== 'true' || error.code !== 'MODULE_NOT_FOUND') throw error;
  const dependency = /^Cannot find module '([^']+)'/.exec(error.message)?.[1];
  console.log(JSON.stringify({unavailable: dependency?.startsWith('.') ? dependency : entry}));
  process.exit(0);
}
if (rejection) throw Error(id + ' loaded despite the react-server guard');
const names = target => Object.getOwnPropertyNames(target).sort();
console.log(JSON.stringify(typeof value === 'function'
  ? {entry: names(value).filter(name => !['length', 'name', 'prototype'].includes(name)), factory: names(value({}))}
  : names(value)));
// The browser renderer keeps a MessageChannel alive. This probe only reads exports.
process.exit(0);`,
    built, id, entry, String(allowMissing), rejection,
  ], {env: {...process.env, NODE_OPTIONS: '', NODE_ENV: mode}, encoding: 'utf8', timeout: 15000}));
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
  const advertised = (pkg, entries) => Object.fromEntries(Object.entries(entries).map(([subpath, file]) => [
    subpath, forModes(mode => inspectBuilt(built, pkg + subpath,
      pkg + '/' + file, mode, {allowMissing: true})),
  ]));
  const serverEntries = Object.fromEntries(domFiles.map(target => [`/server.${target}`, `server.${target}.js`]));
  const relatedDom = {
    '/static': 'static.node.js', '/static.browser': 'static.browser.js',
    '/static.edge': 'static.edge.js', '/static.node': 'static.node.js',
    '/profiling': 'profiling.js', '/test-utils': 'test-utils.js',
    '/unstable_testing': 'unstable_testing.js',
    '/unstable_server-external-runtime': 'unstable_server-external-runtime.js',
  };
  const relatedReconciler = {'/constants': 'constants.js', '/reflection': 'reflection.js'};
  function related(pkg, entries) {
    const modes = advertised(pkg, entries);
    return Object.fromEntries(Object.entries(entries).map(([entry, file]) => [pkg + entry, {
      source: sourceNames(file, pkg), built: modes[entry],
    }]));
  }
  const rejectsServerImport = subpath => {
    const file = conditions['./' + subpath]['react-server'].slice(2);
    const rejection = packageSource('react-dom', 'npm/' + file).match(/throw new Error\(\s*'([^']+)'/)[1];
    return forModes(mode => inspectBuilt(built, 'react-dom/' + subpath, 'react-dom/' + file, mode,
      {server: true, rejection}));
  };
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
      fbModernSource: domSource('src/ReactDOMFB.modern.js'),
      serverSource: domSource('src/ReactDOMReactServer.js'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-dom', 'react-dom/index.js', mode)),
      serverCommonJS: forModes(mode => inspectBuilt(built, 'react-dom', 'react-dom/react-dom.react-server.js', mode, {server: true})),
    },
    'react-dom/client': {
      conditions: conditions['./client'],
      source: domSource('client.js'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-dom/client', 'react-dom/client.js', mode)),
      serverRejection: rejectsServerImport('client'),
    },
    'react-dom/server': {
      conditions: conditions['./server'],
      source: domSource('server.js'),
      wrappers: serverWrappers,
      commonJS: advertised('react-dom', {'/server': 'server.node.js', ...serverEntries}),
      serverRejection: rejectsServerImport('server'),
    },
    'react-reconciler': {
      source: sourceNames('index.js', 'react-reconciler'),
      commonJS: forModes(mode => inspectBuilt(built, 'react-reconciler', 'react-reconciler/index.js', mode)),
    },
    sharedFizzBundle: forModes(mode => inspectBuilt(built, './modern-node',
      `react-dom/cjs/react-dom-server.node.${mode}.js`, mode)),
    adjacentEntries: {
      ...related('react-dom', relatedDom),
      ...related('react-reconciler', relatedReconciler),
    },
    adjacentDomConditions: Object.fromEntries(Object.entries(relatedDom)
      .map(([entry]) => ['.' + entry, conditions['.' + entry]])),
    experimentalTestingSource: domSource('unstable_testing.experimental.js'),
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
