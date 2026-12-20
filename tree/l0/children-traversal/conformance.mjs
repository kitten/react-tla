import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/adapter/class-host.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const read = name => readFileSync(new URL(name + '.tla', import.meta.url), 'utf8');
const modules = {ChildrenTraversal: read('ChildrenTraversal'), ChildrenContract: read('ChildrenContract')};
function entryPath(key) {
  // The fixtures use lowercase letter keys and single-digit positions.
  assert.equal(key.match(/^\.(?:\$[a-z]+|[0-9])(?::(?:\$[a-z]+|[0-9]))*$/)?.[0], key);
  return key.slice(1).split(':').map(segment =>
    segment.startsWith('$') ? segment.slice(1) : Number(segment));
}

const literal = value => Array.isArray(value) ? `<<${value.map(literal).join(', ')}>>` :
  typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : JSON.stringify(value);

async function accepts(name, visited, output, only) {
  const value = (sequence, index) => `[i \\in DOMAIN ${sequence} |-> ${sequence}[i].${index}]`;
  const paths = output.flatMap(([, , path], index) => path === null ? [] :
    [`  /\\ output'[${index + 1}].path = ${literal(path)}`]).join('\n');
  const result = await check({
    source: `---- MODULE ChildrenReplay ----
EXTENDS ChildrenTraversal
ReplayNext ==
  /\\ selected = "none" /\\ Probe(${literal(name)}) /\\ UNCHANGED remaining
  /\\ ${value("visits'", "kind")} = ${literal(visited.map(([kind]) => kind))}
  /\\ ${value("visits'", "value")} = ${literal(visited.map(([, value]) => value))}
  /\\ ${value("output'", "kind")} = ${literal(output.map(([kind]) => kind))}
  /\\ ${value("output'", "value")} = ${literal(output.map(([, value]) => value))}
${paths}
  /\\ only' = ${literal(only)}
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == selected = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Inputs = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: module => modules[module],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

export async function observeChildren(variant) {
  const {react} = classHost(variant);
  const {Children, Fragment, createElement: h} = react;
  const element = h('item', {key: 'k'});
  const fragment = h(Fragment, {key: 'f'}, h('ignored'));
  function describe(value) {
    if (value === null) return ['null', ''];
    if (value.type === Fragment) return ['fragment', 'group'];
    if (typeof value === 'string') return ['text', value];
    return ['element', value.type];
  }
  const results = [];
  for (const [name, input] of [
    ['nested', [fragment, [false, element], 'x']], ['single', element],
    ['empty', null], ['wrapped', [element]],
  ]) {
    const visits = [];
    Children.forEach(input, (child, index) => {
      assert.equal(index, visits.length);
      visits.push(describe(child));
    });
    assert.equal(Children.count(input), visits.length);
    const output = Children.toArray(input).map(child =>
      [...describe(child), react.isValidElement(child) ? entryPath(child.key) : null]);
    let only = false;
    try {
      assert.equal(Children.only(input), input);
      only = true;
    } catch (error) {
      if (error instanceof assert.AssertionError) throw error;
      assert.match(error.message, /expected to receive a single React element child/);
    }
    assert.ok(await accepts(name, visits, output, only), `Children replay rejected ${name}`);
    if (name === 'nested') {
      const changedKey = output.map(([kind, value, path]) =>
        [kind, value, kind === 'element' ? ['k'] : path]);
      assert.equal(await accepts(name, visits, changedKey, only), false);
      assert.throws(() => entryPath('!1:$k'), assert.AssertionError);
      assert.throws(() => entryPath('.1!:$k'), assert.AssertionError);
    }
    results.push({name, visits, output, only});
  }
  return {traversal: results, mapping: await observeMapping(react)};
}

async function acceptsMapping(name, keys) {
  function describe(key) {
    const [first, rest, extra] = key.split('/');
    assert.equal(extra, undefined, `Unexpected slash in mapped key ${key}`);
    if (rest === undefined) return ['element', entryPath(first), '', []];
    if (first.startsWith('.')) return ['array', entryPath(first), '', entryPath(rest)];
    assert.equal(first.match(/^[a-z]+$/)?.[0], first);
    return ['element', entryPath(rest), first, []];
  }
  const expected = keys.map(key => {
    const [kind, path, replacement, relative] = describe(key);
    return `Path(${literal(kind)}, ${literal(path)}, ${literal(replacement)}, ${literal(relative)})`;
  }).join(', ');
  const result = await check({
    source: `---- MODULE ChildrenMapReplay ----
EXTENDS ChildrenMapping
ReplayNext ==
  /\\ chosen = "none" /\\ Probe(${literal(name)}) /\\ UNCHANGED remaining
  /\\ observed' = <<${expected}>>
ReplaySpec == Init /\\ [][ReplayNext]_vars
NeverAccepted == chosen = "none"
====`,
    config: 'SPECIFICATION ReplaySpec\nCONSTANTS Budget = 0 Cases = {}\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => name === 'ChildrenMapping' ? read(name) : modules[name],
  });
  if (result.status === 'invariant-violation' && result.violation.name === 'NeverAccepted') return true;
  assert.equal(result.status, 'success', result.failure?.message);
  return false;
}

async function observeMapping(react) {
  const {Children, createElement: h} = react;
  const original = h('source', {key: 'k'});
  const replacement = key => h('mapped', {key});
  const profiles = [
    ['same', original, replacement('k')],
    ['changed', original, replacement('new')],
    ['group', [[original]], [replacement('left'), null, replacement('right')]],
    ['omitted', original, null],
  ];
  const observations = [];
  for (const [name, input, output] of profiles) {
    let visits = 0;
    const mapped = Children.map(input, (child, index) => {
      visits++;
      assert.equal(child, original);
      assert.equal(index, 0);
      return output;
    });
    assert.equal(visits, 1);
    const keys = mapped.map(element => element.key);
    assert.ok(await acceptsMapping(name, keys), `Children map rejected ${name}: ${keys.join(', ')}`);
    if (name === 'changed') {
      assert.equal(await acceptsMapping(name, ['.$k']), false);
      await assert.rejects(acceptsMapping(name, ['new/.$k/ignored']), /Unexpected slash/);
    }
    observations.push({name, keys});
  }
  return observations;
}
