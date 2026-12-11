import assert from 'node:assert/strict';
import { cases, recipe } from './words.mjs';

const set = values => '{' + [...values].sort((a, b) => a - b).join(', ') + '}';
const graphs = new Set();
for (const scenario of cases) {
  const word = recipe(scenario);
  const { positions, rows, ids } = word;
  const role = name => positions.get(ids[name]);
  const need = rows.map(row => set(row.needs.map(id => positions.get(id))));
  const eager = rows.flatMap((row, index) => row.eager ? [index + 1] : []);
  const first = role(scenario.order[0]);
  const setWriter = positions.get(parseInt(word.setHome.slice(1).split(':')[0], 16));
  graphs.add(`[need |-> <<${need.join(', ')}>>, eager |-> ${set(eager)},
  a |-> ${role('a')}, b |-> ${role('b')}, alias |-> ${role('alias')}, keys |-> ${set([role('h'), role('i')])},
  first |-> ${first}, discover |-> ${scenario.rootHandles ? 1 : first},
  mapList |-> ${positions.get(word.map)}, setList |-> ${positions.get(word.set)}, setWriter |-> ${setWriter}]`);
}
assert.equal(cases.length, 16);
assert.equal(graphs.size, 8);
export const moduleText = `---- MODULE MixedCollectionGraphs ----
MixedCollectionGraphs == {
${[...graphs].join(',\n')}
}
====
`;
