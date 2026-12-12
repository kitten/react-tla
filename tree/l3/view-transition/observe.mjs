import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const [source] = process.argv.slice(2);
const main = source === 'main';
const published = createRequire(new URL('../../../harness/package.json', import.meta.url));
const require = main ? createRequire(new URL('../../../.react/source/build/node_modules/react/package.json', import.meta.url)) : published;
const {JSDOM} = published('jsdom');
const {window} = new JSDOM('<div id="app"></div>');
const {document, Element, DOMRect} = window;
Object.assign(globalThis, {window, document, getComputedStyle: window.getComputedStyle.bind(window), CSS: {escape: value => value}});
Object.defineProperty(document, 'fonts', {value: {status: 'loaded', ready: Promise.resolve()}});
Element.prototype.getAnimations = () => [];
Element.prototype.animate = () => ({cancel() {}, finished: Promise.resolve()});
Element.prototype.getBoundingClientRect = function () {
  return new DOMRect(0, 0, this.textContent.length * 10 + 10, 20);
};
const {createElement: h, ViewTransition, startTransition, addTransitionType, unstable_startGestureTransition} = require('react');
const {createRoot} = require('react-dom/client');
const {flushSync} = require('react-dom');
const container = document.getElementById('app');
const root = createRoot(container);
const captured = [];
const phases = [];
document.startViewTransition = ({update, types}) => {
  captured.push({before: container.textContent, types: [...(types ?? [])], after: ''});
  const frame = captured.at(-1);
  update();
  frame.after = container.textContent;
  return {ready: Promise.resolve(), finished: Promise.resolve(), skipTransition() {}};
};
const phase = name => () => phases.push(name);
const scene = text => h(ViewTransition, {onEnter: phase('enter'), onExit: phase('exit')}, h('div', null, text));
async function until(test, label) {
  for (let i = 0; i < 100 && !test(); i++) await new Promise(resolve => setImmediate(resolve));
  assert.ok(test(), label + JSON.stringify({captured, phases, text: container.textContent}));
}
flushSync(() => root.render(scene('sync')));
assert.equal(container.textContent, 'sync');
const syncInvoked = captured.length;
flushSync(() => root.render(null));
startTransition(() => {
  addTransitionType('forward');
  addTransitionType('forward');
  addTransitionType('selected');
  root.render(scene('next'));
});
await until(() => phases.includes('enter'), 'Expected a transition enter callback');
startTransition(() => root.render(null));
await until(() => phases.includes('exit'), 'Expected a transition exit callback');
let gesture = {supported: false};
if (main) {
  let rejected = false;
  assert.throws(() => unstable_startGestureTransition(null, () => {throw Error('called without a timeline');}),
    error => {rejected = true; return /Timeline is required|Minified React error #553\b/.test(error.message);});
  let calls = 0;
  const cancel = unstable_startGestureTransition({currentTime: 0}, () => {calls++;});
  cancel();
  gesture = {supported: true, rejected, calls, newCaptures: captured.length - 2};
} else assert.equal(unstable_startGestureTransition, undefined);
flushSync(() => root.unmount());
window.close();
console.log(JSON.stringify({syncInvoked, captured, phases, gesture}));
