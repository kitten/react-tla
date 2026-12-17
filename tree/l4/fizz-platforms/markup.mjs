import assert from 'node:assert/strict';
import {h, load, pin, React, target} from './packages.mjs';

const flight = target === 'server';
const trace = [{state: {pin, flight, step: 0}}];
function record(result, rejected = false, reported = false) {
  trace.push({state: {step: trace.length, result, rejected, reported}});
}
if (!pin) {
  assert.throws(() => load.resolve('react-markup'), {code: 'MODULE_NOT_FOUND'});
  for (const pkg of [React, load('react-dom')]) assert.equal('experimental_renderToHTML' in pkg, false);
  const label = h('strong', null, 'x', '&', 'y');
  assert(React.isValidElement(label));
  if (!flight) assert.equal(load('react-dom/server').renderToStaticMarkup(label), '<strong>x&amp;y</strong>');
  record('missing');
} else {
  const render = load('react-markup').experimental_renderToHTML;
  const errors = [];
  const options = {identifierPrefix: 'y-', onError(e) {errors.push(e);}};
  function Label() { return h('strong', {id: React.useId()}, 'x', '&', 'y'); }
  const html = await render(h(Label), options);
  const match = html.match(/^<strong id="_y-(R_0|S_1)_">x&amp;y<\/strong>$/);
  assert(match, html);
  record(match[1] === 'S_1' ? 'server-id' : 'tree-id');
  const entered = Promise.withResolvers(), wait = Promise.withResolvers();
  let settled = false;
  function Body() {
    entered.resolve();
    return h('div', null, wait.promise);
  }
  const pending = render(h(React.Suspense, {fallback: 'wait'}, h(Body)), options)
    .finally(() => {settled = true;});
  await entered.promise;
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(settled, false);
  record('pending');
  wait.resolve('ok');
  assert.equal(await pending, '<div>ok</div>');
  assert.deepEqual(errors, []);
  record('complete');

  const failure = new Error('original');
  function Throw() { throw failure; }
  for (const element of [h('b', {ref: {current: null}}), h('i', {onClick() {}}), h(Throw)]) {
    const reason = await render(element, options).then(() => assert.fail('resolved'), e => e);
    assert.equal(errors.length, 1);
    assert.equal(errors[0], reason);
    const result = reason === failure ? 'original'
      : /^Refs cannot be used in Server Components/.test(reason.message) ? 'server-ref'
      : /^Cannot pass ref in renderToHTML/.test(reason.message) ? 'markup-ref'
      : /^Event handlers cannot be passed to Client Component props/.test(reason.message) ? 'server-event'
      : /^Cannot pass event handlers \(onClick\) in renderToHTML/.test(reason.message) ? 'markup-event'
      : assert.fail(reason.message);
    record(result, true, errors.length === 1);
    errors.length = 0;
  }
}
process.stdout.write(JSON.stringify({Markup: [trace]}));
