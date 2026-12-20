import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const root = new URL('../../../', import.meta.url);
const pinned = createRequire(new URL('.react/source/build/node_modules/react/package.json', root));
const release = createRequire(new URL('harness/package.json', root));
const tla = readFileSync(new URL('ElementRecord.tla', import.meta.url), 'utf8');

async function accepts(name, fields, valid, hasPropKey, childIsArray) {
  const result = await check({
    source: `---- MODULE ElementReplay ----
EXTENDS ElementRecord
ReplayNext ==
  /\\ observed = "none" /\\ Probe(${JSON.stringify(name)}) /\\ UNCHANGED left
  /\\ Fields(result') = <<${fields.map(field => JSON.stringify(field)).join(', ')}>>
  /\\ result'.hasPropKey = ${hasPropKey ? 'TRUE' : 'FALSE'}
  /\\ result'.childIsArray = ${childIsArray ? 'TRUE' : 'FALSE'}
  /\\ Valid(result') = ${valid ? 'TRUE' : 'FALSE'}
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == observed = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Cases = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'ElementRecord' ? tla : undefined,
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeElementRecord({source, mode}) {
  assert.equal(process.env.NODE_ENV, mode);
  const req = source === 'main' ? pinned : release;
  const {createElement, cloneElement, isValidElement, Fragment} = req('react');
  const {jsx, jsxs, Fragment: runtimeFragment} = req('react/jsx-runtime');
  const {jsxDEV, Fragment: devFragment} = req('react/jsx-dev-runtime');
  assert.equal(runtimeFragment, Fragment);
  assert.equal(devFragment, Fragment);
  const ref = () => {};
  const props = {label: 'keep', ref, children: 'config'};
  const original = createElement('span', {...props, key: 'old'}, 'original');
  const warn = console.error;
  const warnings = [];
  let changedKey;
  try {
    console.error = message => warnings.push(String(message));
    changedKey = jsx('span', {...props, key: 'spread'}, 'arg');
  } finally {
    console.error = warn;
  }
  if (mode === 'development') assert.ok(warnings.some(message => /key.*spread|spread.*key/s.test(message)));
  else assert.deepEqual(warnings, []);
  const shapes = [
    ['create', createElement('span', {...props, key: 7}, 'argument')],
    ['jsxKey', changedKey],
    ['jsxArgument', jsx('span', {...props}, 'arg')],
    ['clone', cloneElement(original, {key: 'new', label: 'changed', ref: undefined}, 'replacement')],
    ['cloneNullRef', cloneElement(original, {ref: null})],
    ['ordinary', {type: 'span', key: 'old', props: original.props}],
  ];
  const staticChild = jsxs('span', {...props, children: ['config']}, 'arg');
  assert.deepEqual(staticChild.props.children, ['config']);
  shapes.push(['jsxStatic', staticChild]);
  if (mode === 'development') shapes.push(['jsxArgument', jsxDEV('span', {...props}, 'arg', false)]);
  else assert.equal(jsxDEV, undefined);
  const observations = [];
  const alternate = [];
  for (const [name, element] of shapes) {
    const valid = isValidElement(element);
    const hasPropKey = Object.keys(element.props).includes('key');
    const {type, key, props: {label, ref: observedRef, children}} = element;
    const childIsArray = Array.isArray(children);
    const fields = [type, key, label, observedRef === ref ? 'first' : observedRef === null ? 'null' : 'absent', childIsArray ? children[0] : children];
    assert.ok(await accepts(name, fields, valid, hasPropKey, childIsArray), `Element record trace rejected: ${JSON.stringify({name, fields, valid})}`);
    assert.equal(await accepts(name, fields, !valid, hasPropKey, childIsArray), false);
    assert.equal(await accepts(name, fields, valid, !hasPropKey, childIsArray), false);
    assert.equal(await accepts(name, fields, valid, hasPropKey, !childIsArray), false);
    if (['jsxKey', 'cloneNullRef', 'ordinary'].includes(name)) {
      const result = {type, key, label, ref: fields[3], child: fields[4], hasPropKey, childIsArray,
        tag: valid ? 'element' : 'object'};
      alternate.push([{state: {left: 1}}, {state: {left: 0, observed: name, result}}]);
    }
    observations.push({name, fields, valid, childIsArray});
  }
  assert.equal(alternate.length, 3);
  const rejects = [
    ['jsxKey', {hasPropKey: true}],
    ['jsxKey', {childIsArray: true}],
    ['jsxKey', {key: 'arg'}],
    ['cloneNullRef', {ref: 'first'}],
    ['ordinary', {tag: 'element'}],
  ].map(([name, change]) => {
    const bad = structuredClone(alternate.find(trace => trace[1].state.observed === name));
    Object.assign(bad[1].state.result, change);
    return bad;
  });
  checkObservations('l0/element-record/ElementRecord', alternate, {
    configure: () => readFileSync(new URL('ElementRecord.alt.cfg', import.meta.url), 'utf8'), rejects,
  });
  return observations;
}
