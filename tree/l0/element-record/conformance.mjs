import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {check} from '../../../scripts/model-check.mjs';

const root = new URL('../../../', import.meta.url);
const pinned = createRequire(new URL('.react/source/build/node_modules/react/package.json', root));
const release = createRequire(new URL('harness/package.json', root));
const tla = readFileSync(new URL('ElementRecord.tla', import.meta.url), 'utf8');

async function accepts(name, fields, valid) {
  const result = await check({
    source: `---- MODULE ElementReplay ----
EXTENDS ElementRecord
ReplayNext ==
  /\\ observed = "none" /\\ Probe(${JSON.stringify(name)}) /\\ UNCHANGED left
  /\\ Fields(result') = <<${fields.map(field => JSON.stringify(field)).join(', ')}>>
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
  assert.ok(!Object.keys(changedKey.props).includes('key'));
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
  shapes.push(['jsxArgument', {...staticChild, props: {...staticChild.props, children: staticChild.props.children[0]}}]);
  if (mode === 'development') shapes.push(['jsxArgument', jsxDEV('span', {...props}, 'arg', false)]);
  else assert.equal(jsxDEV, undefined);
  const observations = [];
  for (const [name, element] of shapes) {
    const valid = isValidElement(element);
    assert.ok(!Object.keys(element.props).includes('key'));
    const {type, key, props: {label, ref: observedRef, children}} = element;
    const fields = [type, key, label, observedRef === ref ? 'first' : observedRef === null ? 'null' : 'absent', children];
    assert.ok(await accepts(name, fields, valid), `Element record trace rejected: ${JSON.stringify({name, fields, valid})}`);
    assert.equal(await accepts(name, fields, !valid), false);
    observations.push({name, fields, valid});
  }
  return observations;
}
