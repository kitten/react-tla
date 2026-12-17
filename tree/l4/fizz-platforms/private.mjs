import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {instructions} from '../fizz/instructions.mjs';
import {build, dev, h, load, pin, React} from './packages.mjs';

const api = {};
if (pin) {
  const name = 'facebook-www/ReactDOMServerStreaming-' + (dev ? 'dev' : 'prod') + '.js';
  const body = readFileSync(new URL(name, build), 'utf8');
  const flags = {enableTransitionTracing: false, enableSuspenseThrottleConfig: false,
    enableViewTransition: false, enableViewTransitionParentEnterExit: false};
  compileFunction(body, ['exports', 'require', '__DEV__'])(
    api, name => name === 'ReactFeatureFlags' ? flags : load(name), dev);
} else {
  assert.throws(() => load.resolve('react-server-dom-fb'), {code: 'MODULE_NOT_FOUND'});
  const server = load('react-dom/server.node');
  for (const key of ['renderToStream', 'renderNextChunk', 'abortStream', 'debug', 'hasFinished']) {
    assert.equal(key in server, false);
  }
  assert.equal(server.renderToString(h('b', null, 'done')), '<b>done</b>');
}

function classify(html) {
  if (!html) return '';
  if (html === '<main><!--$--><b>done</b><!--/$--></main>') return 'inline';
  if (html === '<main><!--$?--><template id="B:0"></template>wait<!--/$--></main>' +
    '<script>requestAnimationFrame(function(){$RT=performance.now()});</script>') return 'shell';
  if (/^<main><!--\$!--><template data-dgst="id"[^>]*><\/template>wait<!--\/\$--><\/main>$/.test(html)) return 'fallback';
  const match = html.match(/^(<div hidden id="S:0"><b>done<\/b><\/div>)?<script>([\s\S]+)<\/script>$/);
  assert(match, html);
  assert.deepEqual([...instructions(match[2], 'id')], [{address: '0', content: match[1] ? '0' : undefined}]);
  return match[1] ? 'publish' : 'handoff';
}

async function run(action) {
  const trace = [{state: {action, step: 0}}];
  if (!pin) return [...trace, {state: {step: 1, chunk: 'public-only'}}];
  const gate = Promise.withResolvers(), failure = new Error('error'), errors = [];
  let ready = action === 'ok';
  function Child() {
    if (action === 'throw') throw failure;
    if (!ready) throw gate.promise;
    return h('b', null, 'done');
  }
  const tree = h('main', null, h(React.Suspense, {fallback: 'wait'}, h(Child)));
  const stream = api.renderToStream(tree, {onError(e) { errors.push(e); return 'id'; }});
  function sample(html = '') {
    const chunk = classify(html);
    const {pendingRootTasks, allPendingTasks, pingedTasks, ...queues} = api.debug(stream);
    assert.deepEqual(queues, {clientRenderedBoundaries: 0, completedBoundaries: 0, partialBoundaries: 0});
    const counts = [pendingRootTasks, allPendingTasks, pingedTasks];
    if (errors.length) {
      assert.equal(errors.length, 1);
      assert.equal(errors[0], failure);
    }
    trace.push({state: {step: trace.length, chunk, counts, done: api.hasFinished(stream), error: !!errors.length}});
  }
  sample();
  sample(api.renderNextChunk(stream));
  sample(api.renderNextChunk(stream));
  if (action === 'abort') api.abortStream(stream, failure);
  if (action === 'finish') {
    ready = true;
    gate.resolve();
    await gate.promise;
  }
  sample();
  sample(api.renderNextChunk(stream));
  sample(api.renderNextChunk(stream));
  return trace;
}

const traces = [];
for (const action of pin ? ['ok', 'throw', 'finish', 'abort'] : ['absent']) traces.push(await run(action));
process.stdout.write(JSON.stringify({PrivateFizz: traces}));
