import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {assertDOMStamps, domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {sourceEntry} from '../hydration-entry/pin.mjs';

const [source, mode] = process.argv.slice(2);
assert(['main', 'release'].includes(source));
assert.equal(process.env.NODE_ENV, mode);
const main = source === 'main';
const {published, require: load} = domHostRequires(source);
if (main) assertDOMStamps();
else for (const name of ['react', 'react-dom', 'react-art']) assert.equal(load(name + '/package.json').version, '19.3.1');
const window = installHostDOM(published);
// ART checks for 2D canvas support during import. This fixture selects SVG.
window.HTMLCanvasElement.prototype.getContext = () => null;
const art = createRequire(main ? new URL('../../../.react/source/package.json', import.meta.url) : load.resolve('react-art'));
const {createElement: h, createRef} = load('react');
const {createRoot} = load('react-dom/client');
const {flushSync} = load('react-dom');
const {Surface, Shape, Group, LinearGradient} = main ? await sourceEntry('react-art/index', mode, true, {
  'art/core/transform': art('art/core/transform'), 'art/modes/current': art('art/modes/current'),
  'art/modes/fast-noSideEffects': art('art/modes/fast-noSideEffects'),
}) : load('react-art');
art('art/modes/current').setCurrent(art('art/modes/svg'));
const trace = [{state: {phase: 'start'}}];
const record = (phase, result) => trace.push({state: {phase, result}});
const container = document.createElement('div');
document.body.appendChild(container);
const root = createRoot(container);
const ref = createRef();
const calls = [];
const first = function(event) {
  assert.equal(this, ref.current);
  calls.push(event.type);
};
const second = {handleEvent(event) { calls.push('object-' + event.type); }};
const gradient = new LinearGradient(['black', 'white']);
function draw(step) {
  const a = h(Shape, {key: 'a', ref, d: step ? 'M0,0L5,5' : 'M0,0L2,2', x: step ? 6 : 2,
    onClick: [first, second, null][step], fill: step ? 'red' : gradient});
  const b = h(Shape, {key: 'b', d: 'M1,1L3,3', fill: 'blue'});
  flushSync(() => root.render(h(Surface, {width: step ? 120 : 80, height: 60},
    h(Group, null, ...(step ? [b, a] : [a, b])))));
}
try {
  draw(0);
  const surface = container.firstChild;
  const [path, sibling] = surface.querySelectorAll('path');
  assert(sibling);
  const original = ref.current;
  const press = () => path.dispatchEvent(new window.MouseEvent('click', {bubbles: true}));
  function read(phase) {
    press();
    assert.equal(container.firstChild, surface);
    const paths = surface.querySelectorAll('path');
    assert.equal(paths.length, 2);
    assert.equal(paths[phase === 'mounted' ? 1 : 0], sibling);
    assert.equal(sibling.getAttribute('d'), 'M1,1L3,3');
    const gradientNode = surface.querySelector('linearGradient');
    if (gradientNode) {
      assert.equal(path.getAttribute('fill'), 'url(#' + gradientNode.id + ')');
      assert.equal(gradientNode.querySelectorAll('stop').length, 2);
    }
    record(phase, {width: surface.getAttribute('width'), height: surface.getAttribute('height'),
      same: ref.current === original, position: [...paths].indexOf(path),
      path: path.getAttribute('d'), transform: path.getAttribute('transform'),
      fill: path.getAttribute('fill').startsWith('url(') ? 'gradient' : path.getAttribute('fill'),
      resources: surface.querySelectorAll('linearGradient').length, calls: calls.splice(0)});
  }
  read('mounted');
  draw(1);
  read('updated');
  draw(2);
  read('removed');
  root.unmount();
  press();
  record('unmounted', {cleared: ref.current === null && !container.firstChild, calls: calls.splice(0)});
  const rejects = [[2, {position: 0}], [2, {resources: 1}], [3, {calls: ['object-click']}]]
    .map(([index, change]) => {
      const bad = structuredClone(trace);
      Object.assign(bad[index].state.result, change);
      return bad;
    });
  rejects.push(trace.filter(({state}) => state.phase !== 'updated'));
  checkObservations('l3/art/ARTSurface', [trace], {rejects});
  console.log(JSON.stringify({source, mode, traces: [trace], rejected: rejects.length}));
} finally {
  window.close();
}
