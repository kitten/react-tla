import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source));
assert.ok(['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const rootURL = new URL('../../../../', import.meta.url);
const published = createRequire(new URL('harness/package.json', rootURL));
const require = source === 'main'
  ? createRequire(new URL('.react/source/build/node_modules/react/package.json', rootURL))
  : published;
if (source === 'main') {
  const pin = readFileSync(new URL('react.sha', rootURL), 'utf8').trim();
  for (const stamp of ['built', 'dom']) {
    assert.equal(readFileSync(new URL(`.react/${stamp}.sha`, rootURL), 'utf8').trim(), pin);
  }
}
const {JSDOM} = published('jsdom');
const {window} = new JSDOM('<main id="root"></main><aside id="portal"></aside>');
Object.assign(globalThis, {window, document: window.document});
const {createElement} = require('react');
const {createPortal, flushSync} = require('react-dom');
const {createRoot} = require('react-dom/client');
const doc = window.document;
const otherDoc = doc.implementation.createHTMLDocument();
const root = doc.getElementById('root');
const portal = doc.getElementById('portal');
const other = otherDoc.body;
const listeners = [];
const eventTypes = new Set(['click', 'mousemove', 'scroll', 'load', 'selectionchange']);
const proto = window.EventTarget.prototype;
const add = proto.addEventListener;
proto.addEventListener = function (kind, callback, options) {
  if (eventTypes.has(kind)) {
    const phase = (typeof options === 'boolean' ? options : options?.capture) ? 'capture' : 'bubble';
    listeners.push({node: this, kind, phase});
  }
  return add.call(this, kind, callback, options);
};
try {
  const owner = createRoot(root);
  flushSync(() => owner.render(createPortal(
    createElement('div', {id: 'child', onScroll() {}}), portal,
  )));
  flushSync(() => createRoot(other).render(null));
} finally {
  proto.addEventListener = add;
}
const targets = new Map([[root, 'root'], [portal, 'portal'], [other, 'other'],
  [doc, 'doc'], [otherDoc, 'other-doc'], [doc.getElementById('child'), 'child']]);
console.log(JSON.stringify(listeners.filter(({node}) => targets.has(node))
  .map(({node, kind, phase}) => ({target: targets.get(node), kind, phase}))));
