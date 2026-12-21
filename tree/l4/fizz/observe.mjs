import { releasePins as pins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { Writable } from 'node:stream';
import { scenarios } from './fixtures.mjs';
import { compileHostBundle, latch } from '../../../kit/host-replay.mjs';

const [source, mode, id, mutant] = process.argv.slice(2);
assert.equal(process.env.NODE_ENV, mode);
const root = new URL('../../../', import.meta.url);
const release = createRequire(new URL('harness/package.json', root));
const fixture = scenarios[id];
let React, server, staticAPI;
const calls = [];
if (source === 'main') {
  for (const name of ['built', 'fizz']) {
    assert.equal(readFileSync(new URL(`.react/${name}.sha`, root), 'utf8'),
      readFileSync(new URL('react.sha', root), 'utf8'), 'Build the pinned React and Fizz bundles');
  }
  const require = createRequire(new URL('.react/source/build/node_modules/react-dom/package.json', root));
  const file = require.resolve(`./cjs/react-dom-server.node.${mode}.js`);
  globalThis.__rtlaFizzProbe = (op, target) => calls.push([op, target]);
  React = require('react');
  if (mutant) {
    // Resolve React and react-dom from the ordinary pinned package.
    server = compileHostBundle(file, readFileSync(mutant, 'utf8'));
  } else server = require(file);
  staticAPI = server;
} else {
  assert.equal(source, 'release');
  for (const name of ['react','react-dom','react-reconciler','scheduler']) {
    assert.equal(release(`${name}/package.json`).version, pins[name]);
  }
  React = release('react');
  server = release('react-dom/server.node');
  staticAPI = release('react-dom/static.node');
}

const h = React.createElement;
function gate() {
  const entered = latch();
  const ready = latch();
  return {entered:entered.promise, promise:ready.promise, release:ready.resolve, read() {
    entered.resolve();
    React.use(ready.promise);
  }};
}

const boundaryGates = Object.fromEntries(fixture.regions.map(r => [r, gate()]));
const rootGate = gate();
let continuing = false;
const rendered = new Set();
function Body({region}) {
  if (!continuing && !fixture.ready?.includes(region)) boundaryGates[region].read();
  rendered.add(region);
  return h('strong', {'data-content':region}, region);
}
function Document() {
  if (fixture.blocked) rootGate.read();
  return h('main', {'data-fizz':'opening'},
    ...fixture.regions.map(region => h(React.Suspense, {
      key:region, fallback:h('em', {'data-waiting':region}, region),
    }, h(Body, {region}))),
    h('footer', null, 'opening ends'));
}
const tree = h(Document);
const observation = [];
const mark = (kind, ...rest) => observation.push([kind, ...rest]);
function streamInto(start) {
  const history = [];
  const listeners = [];
  const shell = latch();
  const done = latch();
  let failure;
  const notify = () => { for (const f of listeners) f(); };
  const sink = new Writable({
    write(bytes, _encoding, callback) {
      history.push(Buffer.from(bytes));
      callback();
      notify();
    },
  });
  const text = () => Buffer.concat(history).toString('utf8');
  sink.on('finish', () => { done.resolve(); notify(); });
  sink.on('error', error => { failure = error.message; done.resolve(); notify(); });
  const request = start({
    onShellReady() { request.pipe(sink); shell.resolve(); },
    onShellError(error) { failure = error.message; shell.resolve(); done.resolve(); notify(); },
    onAllReady() { mark('all-ready'); },
    onError(error) { mark('error', error.message); return 'fixture-error'; },
  });
  let cursor = 0;
  return { request, shell:shell.promise, done:done.promise, failure:() => failure,
    waitingFor(predicate) {
      return new Promise(resolve => {
        const check = () => {
          if (predicate(text()) || failure || sink.writableFinished) {
            const index = listeners.indexOf(check);
            if (index !== -1) listeners.splice(index, 1);
            resolve();
          }
        };
        listeners.push(check);
        check();
      });
    },
    drain() {
      const current = text();
      const newBytes = current.slice(cursor);
      cursor = current.length;
      if (newBytes) mark('bytes', newBytes);
    },
  };
}
const reason = new Error('fixture stop');
if (fixture.prelude) {
  const controller = new AbortController();
  const result = staticAPI.prerenderToNodeStream(tree, {
    signal:controller.signal,
    onError(error) { mark('error', error.message); return 'fixture-error'; },
  });
  await boundaryGates.b.entered;
  if (fixture.pending) {
    mark('available','b');
    boundaryGates.b.release();
    await boundaryGates.b.promise;
    assert.ok(!rendered.has('b'),'Expected to pause before the fulfilled task retried');
    mark('pause','b');
  } else mark('pause');
  controller.abort(reason);
  const {prelude, postponed} = await result;
  const chunks = [];
  for await (const bytes of prelude) chunks.push(Buffer.from(bytes));
  mark('bytes', Buffer.concat(chunks).toString('utf8'));
  mark('prelude-end', postponed !== null);
  continuing = true;
  if (fixture.pending) mark('continue');
  else mark('continue','b');
  const token = JSON.parse(JSON.stringify(postponed));
  const resumed = streamInto(opts => server.resumeToPipeableStream(tree, token, opts));
  await resumed.done;
  resumed.drain();
  mark(resumed.failure() ? 'failure' : 'end', resumed.failure() ?? null);
} else {
  const live = streamInto(opts => server.renderToPipeableStream(tree, opts));
  if (fixture.blocked) {
    await rootGate.entered;
    live.drain(); // Detect bytes before the opening is ready.
  } else {
    await live.shell;
    await live.waitingFor(text => text.includes('</main>'));
    live.drain();
  }
  for (const [op, region] of fixture.steps) {
    if (region) mark(op,region); else mark(op);
    if (op === 'available') {
      boundaryGates[region].release();
      if (fixture.pending) {
        await boundaryGates[region].promise;
        assert.ok(!rendered.has(region),'Expected to abort before the fulfilled task retried');
      } else {
        await live.waitingFor(text => text.includes(`data-content="${region}"`) && text.endsWith('</script>'));
        assert.ok(rendered.has(region));
      }
    } else if (op === 'opening-ready') {
      rootGate.release();
      await live.shell;
    } else live.request.abort(reason);
    live.drain();
  }
  await live.done;
  live.drain();
  mark(live.failure() ? 'failure' : 'end', live.failure() ?? null);
  // Deliver previously blocked inputs only after observing abort's outcome.
  if (fixture.steps.some(([op]) => op === 'abort')) {
    rootGate.release();
    for (const gate of Object.values(boundaryGates)) gate.release();
    await new Promise(resolve => setImmediate(resolve));
    await new Promise(resolve => setImmediate(resolve));
    live.drain();
  }
}
console.log(JSON.stringify({observation, calls}));
