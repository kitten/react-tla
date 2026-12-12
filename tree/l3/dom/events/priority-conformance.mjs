import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import Module, {createRequire} from 'node:module';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout} from 'node:timers/promises';
import {check} from '../../../../scripts/model-check.mjs';
import {tla} from '../conformance.mjs';

const [source, mode] = process.argv.slice(2);
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8').trim();
if (!source) {
  for (const build of ['main', 'release']) {
    for (const variant of ['development', 'production']) {
      process.stdout.write(execFileSync(process.execPath,
        [fileURLToPath(import.meta.url), build, variant],
        {env: {...process.env, NODE_ENV: variant}, timeout: 20000, encoding: 'utf8'}));
    }
  }
} else {
  const published = createRequire(new URL('../../../../harness/package.json', import.meta.url));
  const require = source === 'main'
    ? createRequire(new URL('../../../../.react/source/build/node_modules/react/package.json', import.meta.url))
    : published;
  assert.equal(process.env.NODE_ENV, mode);
  const {JSDOM} = published('jsdom');
  const {window} = new JSDOM('<main></main>');
  Object.assign(globalThis, {window, document: window.document});
  const {createElement: h, useState} = require('react');
  const {flushSync} = require('react-dom');
  const lanes = [];
  let client;
  if (source === 'main') {
    for (const stamp of ['built', 'dom']) {
      assert.equal(read(`../../../../.react/${stamp}.sha`), read('../../../../react.sha'));
    }
    globalThis.__rtlaObserveDOMEventLane = lane => lanes.push(lane);
    const filename = fileURLToPath(new URL(
      `../../../../.react/source/build/node_modules/react-dom/cjs/react-dom-client.${mode}.js`, import.meta.url));
    const text = readFileSync(filename, 'utf8');
    const needle = mode === 'production' ? 'return resolveUpdatePriority();' : 'fiber = resolveUpdatePriority();';
    const replacement = mode === 'production'
      ? 'const lane = resolveUpdatePriority(); globalThis.__rtlaObserveDOMEventLane(lane); return lane;'
      : needle + ' globalThis.__rtlaObserveDOMEventLane(fiber);';
    const begin = text.indexOf('function requestUpdateLane(');
    const end = text.indexOf('function requestDeferredLane(', begin);
    assert.ok(begin >= 0 && end > begin, 'Missing pinned lane probe');
    const body = text.slice(begin, end);
    assert.equal(body.split(needle).length, 2, 'Lane probe anchor changed');
    const bundle = new Module(filename);
    bundle.filename = filename;
    bundle.paths = Module._nodeModulePaths(dirname(filename));
    bundle._compile(text.slice(0, begin) + body.replace(needle, replacement) + text.slice(end), filename);
    client = bundle.exports;
  } else client = require('react-dom/client');

  const observations = [];
  const root = client.createRoot(document.querySelector('main'));
  function Fixture() {
    const [label, setLabel] = useState('');
    return h('div', null, h('output', null, label), h('input', {
      value: label,
      onClick: () => setLabel('click'),
      onMouseMove: () => setLabel('mousemove'),
      onChange: () => setLabel('input'),
    }), h('img', {onLoad: () => setLabel('load')}));
  }
  flushSync(() => root.render(h(Fixture)));
  const label = () => document.querySelector('output').textContent;
  const target = document.querySelector('input');
  for (const kind of ['click', 'mousemove', 'load', 'input']) {
    lanes.length = 0;
    if (kind === 'input') {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(target, 'edited');
    }
    const eventTarget = kind === 'load' ? document.querySelector('img') : target;
    eventTarget.dispatchEvent(new window.Event(kind, {bubbles: kind !== 'load'}));
    const immediate = label() === kind;
    await Promise.resolve();
    const checkpoint = label() === kind;
    for (let attempt = 0; label() !== kind && attempt < 100; attempt++) await setTimeout(5);
    assert.equal(label(), kind, 'The update did not commit');
    const laneNames = {2: 'sync', 8: 'continuous', 32: 'default'};
    if (source === 'main') assert.equal(lanes.length, 1, kind);
    const lane = source === 'main' ? laneNames[lanes[0]] : undefined;
    if (source === 'main') assert.ok(lane, `Unexpected lane ${lanes[0]}`);
    observations.push({kind, immediate, checkpoint, lane});
  }

  async function accepts({kind, immediate, checkpoint, lane}) {
    // Replay one isolated ordinary request and observe its first commit boundary.
    const flush = immediate ? 'ControlledExit' : checkpoint ? 'Checkpoint' : 'Schedule';
    const matchingClass = lane ? ` /\\ observations'[1].class = ${tla(lane)}` : '';
    const config = read('DOMEventPriority.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
      .replace(/^INVARIANT .*$/m, 'INVARIANT NeverAccepted').replace(/^PROPERTY .*$/m, '');
    const trace = `---- MODULE DOMEventPriorityReplay ----
EXTENDS DOMEventPriority
VARIABLE cursor
TraceInit == Init /\\ cursor = 0
TraceNext ==
  /\\ CASE cursor = 0 -> Admit(${tla(kind)}, "none") /\\ UNCHANGED remaining ${matchingClass}
       [] cursor = 1 -> ${flush}
       [] OTHER -> FALSE
  /\\ cursor' = cursor + 1
TraceSpec == TraceInit /\\ [][TraceNext]_<<vars,cursor>>
NeverAccepted == cursor < 2
====
`;
    const result = await check({source: trace, config, loadModule: name =>
      ['DOMEventPriority', 'DOMEventPriorityContract'].includes(name) ? read(name + '.tla')
        : name === 'LaneSelection' ? read('../../../l0/lanes/LaneSelection.tla') : undefined});
    if (result.status === 'success') return false;
    assert.equal(result.status, 'invariant-violation', JSON.stringify(result.failure));
    assert.equal(result.violation.name, 'NeverAccepted');
    return true;
  }

  for (const observation of observations) {
    assert.equal(observation.immediate, observation.kind === 'input');
    assert.ok(await accepts(observation), JSON.stringify(observation));
  }
  assert.equal(await accepts({...observations[1], immediate: true, checkpoint: true}), false);
  console.log(`PASS ${source}/${mode}: four priority and flush traces and early-flush control`);
}
