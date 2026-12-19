import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { packageSource, pin, sourceNames } from './inventory.mjs';

const root = new URL('../../../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8').trim();
const clean = text => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');
const fields = body => [...body.matchAll(/(?:^  |^)([a-zA-Z_]\w*)\??\s*(?=[:(])/gm)].map(m => m[1]);

// Object fields at the outer indentation only. Nested callback parameters
// (including errorInfo) are not additional root options.
function declarations() {
  const entries = [];
  function add(file, type, members, parents, kind = 'option') {
    assert(members.length && new Set(members).size === members.length, 'Empty or repeated fields for ' + type);
    entries.push({file: 'packages/' + file, type, members, parents, kind});
  }
  const source = path => packageSource(path.split('/')[0], path.slice(path.indexOf('/') + 1));
  function options(file, type, parents) {
    const text = clean(source(file));
    const body = text.match(new RegExp('^((?:export )?type ' + type + ' = \\{)([\\s\\S]*?)^\\};', 'm'))?.[2];
    assert(body, 'Missing ' + file + ' ' + type);
    add(file, type, fields(body), parents);
    return fields(body);
  }
  const roots = 'react-dom/src/client/ReactDOMRoot.js';
  options(roots, 'CreateRootOptions', ['react-dom/client.createRoot']);
  options(roots, 'HydrateRootOptions', ['react-dom/client.hydrateRoot']);
  options(roots, 'RootType', ['react-dom/client.createRoot','react-dom/client.hydrateRoot']);
  const hints = 'react-dom/src/shared/ReactDOMTypes.js';
  for (const name of ['Preload','PreloadModule','Preinit','PreinitModule']) {
    options(hints, name + 'Options', ['react-dom.' + name[0].toLowerCase() + name.slice(1)]);
  }
  assert(source(hints).includes('type PreconnectOptions = {crossOrigin?: string}'));
  add(hints,'PreconnectOptions',['crossOrigin'],['react-dom.preconnect']);
  for (const target of ['Node','Browser']) {
    const server = 'react-dom/src/server/ReactDOMFizzServer' + target + '.js';
    const stream = target === 'Node' ? 'renderToPipeableStream' : 'renderToReadableStream';
    options(server, 'Options', ['react-dom/server.' + stream]);
    options(server, 'ResumeOptions', ['react-dom/server.' + (target === 'Node' ? 'resumeToPipeableStream' : 'resume')]);
    const file = 'react-dom/src/server/ReactDOMFizzStatic' + target + '.js';
    options(file, 'Options', ['react-dom/static.' + (target === 'Node' ? 'prerenderToNodeStream' : 'prerender')]);
    options(file, 'ResumeOptions', ['react-dom/static.' + (target === 'Node' ? 'resumeAndPrerenderToNodeStream' : 'resumeAndPrerender')]);
    const flight = 'react-server-dom-webpack/src/server/ReactFlightDOMServer' + target + '.js';
    options(flight, 'Options', ['react-server-dom-webpack/server.' + target.toLowerCase() + '.' + stream]);
  }
  options('react-server-dom-webpack/src/server/ReactFlightDOMServerNode.js', 'PrerenderOptions',
    ['react-server-dom-webpack/static.node.prerender','react-server-dom-webpack/static.node.prerenderToNodeStream']);
  options('react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js','Options',
    ['react-server-dom-webpack/client.node.createFromNodeStream']);
  const hooks = 'react/src/ReactHooks.js';
  for (const [,name,params] of clean(source(hooks)).matchAll(/^export function (use\w*)(?:<[^\n]*>)?\(([\s\S]*?)\): /gm)) {
    const args = [...params.matchAll(/(?:^|,)\s*(\w+)\??:/g)].map(m => m[1]);
    if (args.length) add(hooks,name,args,['react.' + (['useMemoCache','useCacheRefresh'].includes(name) ? 'unstable_' : '') + name],'argument');
  }
  const events = 'react-dom-bindings/src/events/SyntheticEvent.js';
  const definitions = clean(source(events));
  for (const [,type,body] of definitions.matchAll(/^const (\w+Interface): EventInterfaceType = \{([\s\S]*?)^\};/gm)) {
    const keys = fields(body);
    if (keys.length) add(events, type,keys,['react.DOM events'],'event-field');
  }
  const client = 'react/src/ReactClient.js';
  add(client, 'Children', source(client).match(/const Children = \{([^}]+)\}/)[1].split(',').map(s=>s.trim()).filter(Boolean), ['react.Children'],'method');
  const component = 'react/src/ReactBaseClasses.js';
  add(component,'Component',[...source(component).matchAll(/^Component\.prototype\.(\w+) = function/gm)].map(m=>m[1]),
    ['react.Component','react.PureComponent'],'method');
  const lifecycle = 'react-reconciler/src/ReactFiberClassComponent.js';
  const methods = [...new Set([...clean(source(lifecycle)).matchAll(/\b(?:instance|ctor)\.((?:UNSAFE_)?component(?:Did|Will)\w+|shouldComponentUpdate|get(?:DerivedStateFromProps|SnapshotBeforeUpdate|DerivedStateFromError))/g)].map(m => m[1]))].sort();
  add(lifecycle,'Lifecycle',methods.filter(name => !/Recieve|DidReceiveProps|DidUnmount/.test(name)),['react.Component','react.PureComponent'],'method');
  for (const [file,method] of [['ReactFiberCommitEffects','componentWillUnmount'],['ReactFiberThrow','componentDidCatch']]) {
    const path = 'react-reconciler/src/' + file + '.js';
    assert(clean(source(path)).includes('.'+method+'('));
    add(path,'Lifecycle',[method],['react.Component','react.PureComponent'],'method');
  }
  const members = [...new Set([...definitions.matchAll(/^(?: +this\.(\w+)\s*=|    (\w+): function)/gm)].map(m => m[1] ?? m[2]).filter(name => !name.startsWith('_')))];
  add(events,'SyntheticEvent',members,['react.DOM events'],'event-field');
  return entries;
}

function probe(directory, entries, mode, server, expected) {
  return JSON.parse(execFileSync(process.execPath, [
    ...(server ? ['--conditions=react-server'] : []), '-e', `
      const {createRequire} = require('node:module');
      const {join,relative} = require('node:path');
      const [dir, version, ...entries] = process.argv.slice(1);
      const load = createRequire(join(dir, 'package.json'));
      if (version && (load('react/package.json').version !== version || load('react-dom/package.json').version !== version)) throw Error('Unexpected release peers');
      const rows = entries.map(entry => {
        const path = relative(dir,load.resolve(entry));
        if (path.startsWith('..')) throw Error('Wrong package root ' + entry);
        const target = load(entry);
        return [entry,Object.getOwnPropertyNames(target).sort()];
      });
      process.stdout.write(JSON.stringify(Object.fromEntries(rows)));
    `, directory, expected, ...entries,
  ], {env:{...process.env, NODE_ENV: mode, NODE_OPTIONS:'', NODE_PATH:''},encoding:'utf8'}));
}

export function captureSurface() {
  for (const stamp of ['built','dom','flight']) assert.equal(read('.react/' + stamp + '.sha'),pin,'Stale ' + stamp);
  const extra = {};
  const entries = ['react-native-renderer/fabric','react-test-renderer/index','scheduler/index',
    'react/jsx-runtime','react/jsx-dev-runtime','react/compiler-runtime','scheduler/unstable_mock'];
  for (const target of ['node','browser','edge']) for (const side of ['server','client','static']) {
    entries.push('react-server-dom-webpack/' + side + '.' + target);
  }
  for (const key of entries) {
    const [pkg,file] = key.split('/');
    extra[key.replace(/\/index$/,'')] = sourceNames(file+'.js',pkg);
  }
  const runtime = [];
  const release = JSON.parse(read('package.json')).peerDependencies.react;
  for (const channel of ['release','pin']) {
    const dir = realpathSync(new URL(channel === 'release' ? './' : '.react/source/build/',root));
    for (const mode of ['development','production']) for (const server of [false,true]) {
      const entries = server ? ['react','react-dom'] : ['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','scheduler','scheduler/unstable_mock'];
      if (channel === 'release' && !server) entries.push('react-dom/server','react-dom/static');
      if (channel === 'pin') entries.push(...(server ? ['react-server-dom-webpack/server.node','react-server-dom-webpack/static.node'] : ['react-server-dom-webpack/client.node']));
      runtime.push({channel, mode, condition: server ? 'react-server' : 'default',
        entries:probe(dir, entries, mode, server,channel === 'release' ? release : '')});
    }
  }
  return {schemaVersion:1,pin,release,extra,fields:declarations(),runtime};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(captureSurface(),null,2));
