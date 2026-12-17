import assert from 'node:assert/strict';
import {AsyncLocalStorage} from 'node:async_hooks';
import {PassThrough} from 'node:stream';
import {instructions} from '../fizz/instructions.mjs';
import {React, dev, h, load, pin, target} from './packages.mjs';

if (target === 'storedEdge') globalThis.AsyncLocalStorage = AsyncLocalStorage;
const platform = target === 'storedEdge' ? 'edge' : target;
assert.equal(typeof Bun === 'object', platform === 'bun');
const flight = target === 'flight';
const server = load(flight ? 'react-server-dom-webpack/server.node' : 'react-dom/server.' + platform);
const statics = !flight && load('react-dom/static.' + (platform === 'bun' ? 'node' : platform));

function Label() {
  return h('b', {id: React.useId()}, 'A', '&', 'B');
}
const separated = '<b id="_q-R_0_">A<!-- -->&amp;<!-- -->B</b>';
const joined = '<b id="_q-R_0_">A&amp;B</b>';
function legacy(plain) {
  const render = plain ? server.renderToStaticMarkup : server.renderToString;
  const trace = [{state: {plain, dev, platform, step: 0}}];
  const options = {identifierPrefix: 'q-'};
  const text = render(h(Label), options);
  assert([joined, separated].includes(text));
  trace.push({state: {step: 1, output: ['prefixed', text === joined ? 'joined' : 'separated', 'escaped']}});
  function Wait() { throw new Promise(() => {}); }
  for (const waiting of [false, true]) {
    const child = waiting ? h(Wait) : h('b', null, 'ready');
    const tree = h('article', null, h(React.Suspense, {fallback: h('b', null, 'wait')}, child));
    const result = render(tree, options);
    const template = result.match(/<template([^>]*)><\/template>/);
    const diagnostic = Boolean(template?.[1]);
    if (diagnostic) assert.match(template[1], /renderToString.*does not support Suspense/);
    const value = waiting ? 'wait' : 'ready';
    const inner = '<b>' + value + '</b>';
    const marker = template ? 'handoff' : result.includes('<!--$-->') ? 'completed' : 'none';
    const wrapped = marker === 'none' ? inner
      : (template ? '<!--$!-->' + template[0] : '<!--$-->') + inner + '<!--/$-->';
    assert.equal(result, '<article>' + wrapped + '</article>');
    trace.push({state: {step: trace.length, output: [marker, value], diagnostic}});
  }
  const failure = new Error('root');
  function Throw() { throw failure; }
  assert.throws(() => render(h(Throw), options), e => e === failure);
  trace.push({state: {step: 4, output: ['thrown'], diagnostic: false}});
  return trace;
}

async function text(stream) {
  const buffers = [];
  for await (const chunk of stream) buffers.push(Buffer.from(chunk));
  return Buffer.concat(buffers).toString();
}

function opening(html) {
  const tags = new Map([
    ['<link rel="preload" as="script" fetchPriority="low" nonce="abc" href="/x.js"/>', 'preload'],
    ['<link rel="modulepreload" fetchPriority="low" nonce="abc" href="/y.js"/>', 'modulepreload'],
    [separated, 'prefixed'],
    ['<script nonce="abc" id="_q-R_">go()</script>', 'inline'],
    ['<script src="/x.js" nonce="abc" async=""></script>', 'script'],
    ['<script type="module" src="/y.js" nonce="abc" async=""></script>', 'module'],
  ]);
  const chunks = [];
  while (html) {
    const match = [...tags.keys()].find(tag => html.startsWith(tag));
    assert(match, html);
    chunks.push(tags.get(match));
    html = html.slice(match.length);
  }
  return chunks;
}

function continuation(html) {
  const match = html.match(/^<div hidden id="(z-S:0)"><strong>(ok)<\/strong><\/div><script nonce="([^"]+)">([\s\S]+)<\/script>$/);
  assert(match, html);
  const [, segment, body, nonce, code] = match;
  assert.equal(code.split('$RC("z-B:0","z-S:0")').length, 2);
  const instruction = code.replace('$RC("z-B:0","z-S:0")', '$RC("B:0","S:0")');
  assert.deepEqual([...instructions(instruction)], [{address: '0', content: '0'}]);
  return {chunks: [segment, body, 'z-B:0'], nonce};
}

async function transport(pipe, resume) {
  const trace = [{state: {platform, pipe, resume, step: 0}}];
  const events = [], errors = [], prelude = [];
  let ready = false, token = null, tree = h(Label);
  const options = resume ? {nonce: 'xyz'} : {
    nonce: 'abc', identifierPrefix: 'q-', bootstrapScriptContent: 'go()',
    bootstrapScripts: ['/x.js'], bootstrapModules: ['/y.js'],
  };
  options.onError = error => { errors.push(error); };
  if (resume) {
    const entered = Promise.withResolvers();
    const wait = new Promise(() => {});
    function Body() {
      entered.resolve();
      if (!ready) React.use(wait);
      return h('strong', null, 'ok');
    }
    tree = h('main', null, h(React.Suspense, {fallback: h('b', null, 'wait')}, h(Body)));
    const stop = new AbortController(), reason = new Error('hold');
    const prepare = pipe ? statics.prerenderToNodeStream : statics.prerender;
    const before = prepare(tree, {signal: stop.signal, identifierPrefix: 'z-', onError: options.onError});
    await entered.promise;
    stop.abort(reason);
    const result = await before;
    const html = await text(result.prelude);
    const match = html.match(/^<main><!--\$\?--><template id="(z-B:0)"><\/template><b>(wait)<\/b><!--\/\$--><\/main><script>(.+)<\/script>$/);
    assert(match, html);
    assert.equal(match[3], 'requestAnimationFrame(function(){$RT=performance.now()});');
    prelude.push(match[1], match[2], 'clock');
    assert.equal(errors.length, 1);
    assert.equal(errors.pop(), reason);
    token = JSON.parse(JSON.stringify(result.postponed));
    ready = true;
  }
  trace.push({state: {step: 1, prelude, retained: token !== null}});
  let html;
  if (pipe) {
    const destination = new PassThrough();
    const done = text(destination);
    options.onShellReady = () => events.push('shell');
    options.onAllReady = () => events.push('all');
    const request = resume ? server.resumeToPipeableStream(tree, token, options)
      : server.renderToPipeableStream(tree, options);
    request.pipe(destination);
    html = await done;
  } else {
    const stream = await (resume ? server.resume(tree, token, options)
      : server.renderToReadableStream(tree, options));
    assert(stream instanceof ReadableStream);
    await stream.allReady;
    events.push('ready');
    html = await new Response(stream).text();
  }
  assert.deepEqual(errors, []);
  const observed = resume ? continuation(html)
    : {chunks: opening(html), nonce: html.match(/nonce="([^"]+)"/)[1]};
  trace.push({state: {step: 2, events, ...observed, finished: true}});
  return trace;
}

async function storage(reverse) {
  const owner = new AsyncLocalStorage();
  const contexts = [], completed = [];
  const trace = [{state: {platform: target, pin, reverse, step: 0}}];
  async function start(id) {
    const wake = [], subscribed = Promise.withResolvers();
    const pending = {then(f) { wake.push(f); subscribed.resolve(); }};
    let ready = false;
    function Page() {
      contexts.push(owner.getStore() ?? 'none');
      if (!ready) throw pending;
      return flight ? id : h('b', null, id);
    }
    const request = owner.run(id, () => server.renderToReadableStream(h(Page), {}));
    await subscribed.promise;
    return async () => {
      ready = true;
      owner.run('driver', () => wake.forEach(retry => retry()));
      const html = await new Response(await request).text();
      if (flight) assert.deepEqual(html.split('\n').filter(row => /^0:"/.test(row)), ['0:"' + id + '"']);
      else assert.equal(html, '<b>' + id + '</b>');
      completed.push(id);
    };
  }
  const jobs = [await start('A'), await start('B')];
  const record = () => trace.push({state: {step: trace.length, contexts: [...contexts], completed: [...completed]}});
  record();
  if (reverse) jobs.reverse();
  for (const retry of jobs) {
    await retry();
    record();
  }
  return trace;
}

const traces = {RequestStorage: [await storage(false), await storage(true)]};
if (target !== 'storedEdge' && !flight) {
  traces.LegacyHTML = [legacy(true), legacy(false)];
  traces.FizzPlatforms = [];
  for (const pipe of platform === 'node' || platform === 'bun' ? [false, true] : [false]) {
    for (const resume of [false, true]) traces.FizzPlatforms.push(await transport(pipe, resume));
  }
}
// The browser scheduler keeps a MessagePort alive after all reads.
process.stdout.write(JSON.stringify(traces), () => process.exit(0));
