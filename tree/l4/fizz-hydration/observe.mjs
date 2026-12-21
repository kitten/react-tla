import { releasePins as pins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Writable } from 'node:stream';
import { fixtures } from './fixtures.mjs';
import { compileHostBundle, latch } from '../../../kit/host-replay.mjs';

const [source, mode, id, mutant] = process.argv.slice(2);
const fixture = fixtures[id];
const root = new URL('../../../', import.meta.url);
const release = createRequire(new URL('harness/package.json', root));
const main = source === 'main';
assert.equal(process.env.NODE_ENV,mode);
assert.ok(main || source === 'release');
const packages = ['react','react-dom','react-reconciler','scheduler'];
if (main) {
  const pin = readFileSync(new URL('react.sha',root),'utf8');
  for (const stamp of ['built','dom','fizz'])
    assert.equal(readFileSync(new URL(`.react/${stamp}.sha`,root),'utf8'),pin);
} else {
  for (const name of packages) assert.equal(release(name + '/package.json').version,pins[name]);
}
const req = main ? createRequire(new URL('.react/source/build/node_modules/react-dom/package.json',root)) : release;
const { JSDOM, VirtualConsole } = release('jsdom');
const virtualConsole = new VirtualConsole();
const scriptErrors = [];
virtualConsole.on('jsdomError', error => scriptErrors.push(error.message));
const {window} = new JSDOM('<!doctype html><div id="app"></div>', {
  runScripts:'dangerously', pretendToBeVisual:true, virtualConsole,
});
const {document} = window;
// Fragment parsing does not drive document readiness. Let jsdom finish its
// empty scaffold, then model a document that is loading until stream EOF.
if (document.readyState !== 'complete')
  await new Promise(resolve => window.addEventListener('load',resolve,{once:true}));
Object.defineProperty(document,'readyState',{configurable:true,value:'loading'});
Object.assign(globalThis,{window,document});
const app = document.querySelector('#app');
const React = req('react');
const {createElement:h, Suspense, useLayoutEffect, useState} = React;
const {hydrateRoot} = req('react-dom/client');
const serverFile = main ? req.resolve(`./cjs/react-dom-server.node.${mode}.js`) : '';
let server;
if (mutant) {
  assert.ok(main);
  server = compileHostBundle(serverFile, readFileSync(mutant, 'utf8'));
} else server = main ? req(serverFile) : req('react-dom/server.node');
const staticAPI = main ? server : req('react-dom/static.node');

const writers = [], word = [], layouts = [], clicks = [], errors = [], snapshots = [], host = [];
let marker, earlier, resuming;
let writing = false, resetSeen = false;
globalThis.__rtlaFizzProbe = (op, target) => writers.push([op,target]);
const event = (side,kind,regions = []) => word.push({side,kind,regions});
const send = (kind, regions) => event('server',kind,regions);
const act = (kind, r) => event('client',kind,[r]);
const button = r => app.querySelector(`button[data-region="${r}"]`);
const fallback = () => app.querySelector('[data-fallback]');
const delay = () => new Promise(resolve => setTimeout(resolve,5));
async function until(predicate, message) {
  for (let i = 0; i < 240 && !predicate(); i++) await delay();
  assert.ok(predicate(),message);
}
const entered = latch(), available = latch();

globalThis.__rtlaObserveDOMHydration = (op, [a,b]) => {
  if (op === 'prepareForCommit') {
    assert.equal(writing,false);
    writing = true;
    resetSeen = false;
  }
  if (op === 'resetAfterCommit') {
    assert.equal(writing,true);
    writing = false;
    resetSeen = true;
  }
  if (op === 'commitHydratedSuspenseInstance' || op === 'clearSuspenseBoundary' ||
      op === 'clearSuspenseBoundaryFromContainer') {
    const clearing = op.startsWith('clear');
    assert.equal(writing,clearing,'Boundary operation was in the wrong host phase');
    if (!clearing) assert.ok(resetSeen,'Boundary completed before host reset');
    const target = clearing ? b : a;
    host.push([op,target === marker ? 'late' : target === earlier ? 'early' : 'unknown']);
  }
};

function Button({r, client}) {
  if (!client && r === 'late' && !resuming) {
    entered.resolve();
    React.use(available.promise);
  }
  const [count,setCount] = useState(0);
  const text = client && r === 'late' && fixture.different ? 'different' : r;
  useLayoutEffect(() => {
    assert.equal(writing,false,'Layout ran inside the host write window');
    layouts.push(r);
    assert.ok(button(r)?.isConnected);
    const origin = button(r) === (r === 'early' ? originalEarly : serverLate) ? 'reuse' : 'replace';
    act('begin',r);
    act(origin,r);
    act('settle',r);
  },[]);
  return h('button',{'data-region':r,onClick:() => {
    if (main) assert.ok(host.some(([,region]) => region === r),
      'Interaction preceded the boundary host completion');
    clicks.push(r);
    act('deliver',r);
    setCount(n => n+1);
  }},text + ':' + count);
}
function App({client}) {
  useLayoutEffect(() => { layouts.push('opening'); },[]);
  return h('main',null,...['early','late'].map(r => h(Suspense,{
    key:r,fallback:h('i',{'data-fallback':r},'waiting'),
  },h(Button,{r,client}))),h('footer',null,'untouched'));
}
const tree = h(App,{client:false});
const reason = new Error('stop paired fixture');
const serverErrors = [];
const onError = err => { serverErrors.push(err.message); return 'paired-stop'; };
function pipe(start) {
  const chunks = [], shell = latch(), done = latch();
  const sink = new Writable({write(bytes,_encoding,cb) { chunks.push(Buffer.from(bytes)); cb(); }});
  sink.on('finish',done.resolve);
  const request = start({
    onShellReady() { request.pipe(sink); shell.resolve(); },
    onShellError: shell.resolve,
    onError,
  });
  return { request, shell:shell.promise, done:done.promise,
    bytes:() => Buffer.concat(chunks).toString('utf8') };
}

// Parse each complete fixture batch in the existing document. The detached
// scripts are inert. Preserve the wire before running them in stream order.
function ingest(bytes) {
  word.push({side:'wire',bytes});
  assert.ok(bytes.length,'Expected another batch of real stream bytes');
  const template = document.createElement('template');
  template.innerHTML = bytes;
  for (const node of [...template.content.childNodes]) {
    if (node.nodeName === 'SCRIPT') {
      const script = document.createElement('script');
      script.textContent = node.textContent;
      app.append(script);
      script.remove();
    } else {
      app.append(node);
      if (node.nodeType === 1 && node.hidden) {
        assert.equal(serverLate,undefined,'Unexpected second payload');
        serverLate = node.querySelector('button[data-region="late"]');
        assert.ok(serverLate,'Payload has no late content');
      }
    }
  }
  assert.deepEqual(scriptErrors,[]);
}
let live, postponed, openingBytes, serverLate;
if (fixture.postponed) {
  const controller = new AbortController();
  const result = staticAPI.prerenderToNodeStream(tree,{signal:controller.signal,onError});
  await entered.promise;
  send('pause');
  controller.abort(reason);
  const prelude = await result;
  const chunks = [];
  for await (const bytes of prelude.prelude) chunks.push(Buffer.from(bytes));
  openingBytes = Buffer.concat(chunks).toString('utf8');
  postponed = JSON.parse(JSON.stringify(prelude.postponed));
  assert.ok(postponed);
} else {
  live = pipe(options => server.renderToPipeableStream(tree,options));
  await entered.promise;
  await live.shell;
  await until(() => live.bytes().includes('</main>'),'No live opening');
  openingBytes = live.bytes();
}
ingest(openingBytes);
const originalEarly = button('early');
const originalMain = app.querySelector('main');
const originalFooter = app.querySelector('footer');
const originalFallback = fallback();
const publication = new window.MutationObserver(records => recordPublication(records));
let latePublished = false;
function recordPublication(records) {
  if (serverLate && records.some(record => [...record.addedNodes].includes(serverLate))) latePublished = true;
}
publication.observe(originalMain,{childList:true});
assert.ok(originalEarly && originalFooter && originalFallback && !button('late'));
earlier = originalEarly.previousSibling;
const address = originalFallback.previousSibling;
assert.match(address.id,/^B:[0-9a-f]+$/);
marker = address.previousSibling;
if (postponed) send('saved',['late']);
event('receive','');
event('attach','');
const renderer = hydrateRoot(app,h(App,{client:true}),{
  onRecoverableError: error => errors.push(error.message),
  onUncaughtError: error => { throw error; },
});
function click(node) { node.dispatchEvent(new window.MouseEvent('click',{bubbles:true,cancelable:true})); }
function snapshot(label) {
  recordPublication(publication.takeRecords());
  // Check the entire fixture before reducing each region to its first match.
  // Suspense comments may disappear during recovery.
  const waiting = label === 'waiting';
  assert.equal(app.childNodes.length,1);
  assert.equal(app.firstChild,originalMain);
  assert.ok(!originalMain.hidden);
  const nodes = [...originalMain.childNodes].filter(node => node.nodeType !== window.Node.COMMENT_NODE);
  assert.deepEqual(nodes.map(node => node.nodeName),waiting
    ? ['BUTTON','TEMPLATE','I','FOOTER'] : ['BUTTON','BUTTON','FOOTER'],
    'Unexpected paired region order or count');
  assert.equal(nodes[0],button('early'));
  assert.equal(nodes.at(-2),waiting ? originalFallback : button('late'));
  assert.equal(nodes.at(-1),originalFooter);
  assert.equal(originalFooter.textContent,'untouched');
  if (waiting) {
    assert.equal(nodes[1],address);
    assert.equal(originalFallback.textContent,'waiting');
  }
  for (const node of nodes) {
    if (node === address) continue;
    assert.ok(!node.hidden);
    assert.equal(node.childNodes.length,1);
    assert.equal(node.firstChild.nodeType,window.Node.TEXT_NODE);
  }
  snapshots.push({label,latePublished,early:button('early')?.textContent ?? null,late:button('late')?.textContent ?? null,
    earlyRetained:button('early') === originalEarly,footerRetained:app.querySelector('footer') === originalFooter,
    lateRetained:!!serverLate && button('late') === serverLate, fallback:!!fallback(),
    layouts:[...layouts],clicks:[...clicks],errors:errors.length});
}

await until(() => layouts.includes('opening'),'Opening did not hydrate while stream was pending');
click(originalFallback);
act('select','late');
click(originalEarly);
await until(() => originalEarly.textContent === 'early:1','Inline sibling did not respond before late output');
snapshot('waiting');

const cursor = postponed ? 0 : openingBytes.length;
if (postponed) {
  send('continue',['late']);
  resuming = true;
  live = pipe(options => {
    const request = server.resumeToPipeableStream(tree,postponed,options);
    // The prelude already supplied the shell. This stream can be piped now.
    return request;
  });
  live.request.pipe = live.request.pipe.bind(live.request);
} else if (fixture.disposition === 'handoff') {
  send('abort');
  live.request.abort(reason);
} else {
  send('available',['late']);
  available.resolve();
}
await live.done;
const rest = live.bytes().slice(cursor);
assert.ok(rest,'No continuation or handoff bytes');
ingest(rest);
if (!serverLate) assert.equal(marker.data,'$!','No handoff received for waiting boundary');
send('end');
event('receive','');
Object.defineProperty(document,'readyState',{value:'complete'});
document.dispatchEvent(new window.Event('DOMContentLoaded'));
// Publication can queue React work, but the consumed event precedes its settlement.
await until(() => layouts.includes('late'),'Late boundary did not settle');
if (fixture.different || fixture.disposition === 'handoff')
  await until(() => errors.length > 0,'Expected a recoverable hydration error');
snapshot('settled');
click(button('late'));
const expected = fixture.different ? 'different:1' : 'late:1';
await until(() => button('late')?.textContent === expected,'Late event did not update visible state');
snapshot('interactive');
assert.deepEqual(scriptErrors,[]);
assert.deepEqual(serverErrors,fixture.postponed || fixture.disposition === 'handoff' ? [reason.message] : []);
publication.disconnect();
renderer.unmount();
window.close();
console.log(JSON.stringify({word,writers,host,snapshots}));
