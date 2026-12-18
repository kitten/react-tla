import { releasePins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {assertDOMStamps, domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {checkLifetimes, portalSteps} from './lifetime-replay.mjs';

const [source, mode] = process.argv.slice(2);
assert.ok(['main', 'release'].includes(source) && ['development', 'production'].includes(mode));
assert.equal(process.env.NODE_ENV, mode);
const {require, published} = domHostRequires(source);
if (source === 'main') assertDOMStamps();
else for (const name of ['react', 'react-dom', 'scheduler']) {
  assert.equal(require(name + '/package.json').version, releasePins[name]);
}
const window = installHostDOM(published, '<div id="app"><section>owner</section></div><div id="left"></div><div id="right"></div>');
const {createElement: h, useLayoutEffect, useState} = require('react');
const {hydrateRoot} = require('react-dom/client');
const {createPortal, flushSync} = require('react-dom');
const app = document.getElementById('app');
const original = app.firstChild;
const targets = {left: document.getElementById('left'), right: document.getElementById('right')};
let next = 0, hydrated = false;
function Child() {
  const [token] = useState(() => ++next);
  return h('span', null, token);
}
function Owner({portal}) {
  useLayoutEffect(() => { hydrated = true; }, []);
  return h('section', null, 'owner', portal && createPortal(h(Child), targets[portal.target], portal.key));
}
const errors = [];
const raise = error => errors.push(error);
const root = hydrateRoot(app, h(Owner, {key: 'owner'}), {onRecoverableError: raise, onUncaughtError: raise});
const frames = [];
try {
  for (let i = 0; !hydrated && i < 100; i++) await setImmediate();
  assert.ok(hydrated && app.firstChild === original);
  const inputs = portalSteps.map(([portal]) => ({...portal, owner: 'owner'}));
  inputs.push({...inputs.at(-1), owner: 'replacement'});
  for (const portal of inputs) {
    flushSync(() => root.render(h(Owner, {key: portal.owner, portal})));
    assert.equal(app.firstChild === original, portal.owner === 'owner');
    assert.equal(targets[portal.target].children.length, 1);
    for (const [id, target] of Object.entries(targets)) {
      if (id !== portal.target) assert.equal(target.childNodes.length, 0);
    }
    frames.push({groups: [portal], tokens: [Number(targets[portal.target].textContent)],
      duplicate: false, warned: false, dev: mode === 'development'});
  }
} finally {
  root.unmount();
  window.close();
}
assert.deepEqual(errors, []);
await checkLifetimes({'hydrated-portal': frames});
console.log(JSON.stringify(frames));
