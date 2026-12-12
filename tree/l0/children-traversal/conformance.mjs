import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {classHost} from '../../../harness/class-host.mjs';
import {check} from '../../../scripts/model-check.mjs';

const read = name => readFileSync(new URL(name + '.tla', import.meta.url), 'utf8');
const modules = {ChildrenTraversal: read('ChildrenTraversal'), ChildrenContract: read('ChildrenContract')};
const entryPath = key => key.slice(1).split(':').map(segment =>
  segment.startsWith('$') ? segment.slice(1) : Number.parseInt(segment, 36));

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
    }
    results.push({name, visits, output, only});
  }
  return results;
}
