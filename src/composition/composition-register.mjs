import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL('../../llp/' + name, import.meta.url), 'utf8');

// Retain the historical alphabet. Longer endpoint IDs always have a delimiter.
export const pairId = (left, right) =>
  left.length === 1 && right.length === 1 ? left + right : left + '+' + right;

export function endpoints(assessment, coverage) {
  const ports = new Map();
  for (const [, key, name, bound, needs] of assessment.matchAll(
    /^\|([A-Z])\|\[(\w+)\]\([^|]+\)\|[^|]*\|[^|]*\|([^|]+)\|[^|]+\|([^|]+)\|$/gm,
  ))
    ports.set(key, { module: name + 'Contract', bound, needs });
  for (const [, key, module, bound, needs] of coverage.matchAll(
    /^\| ([A-Z]{2,}) \| (\w+Contract) \| ([^|]+) \| ([^|]+) \|$/gm,
  )) {
    if (ports.has(key)) throw Error('Duplicate endpoint ' + key);
    ports.set(key, { module, bound, needs });
  }
  return ports;
}

export function pairRegister(ports, matrix, register) {
  const records = new Map();
  const original = new Map(matrix.map(row => [row[0], row]));
  const families = new Map();
  for (const [owner, groups] of Object.entries(register.families)) {
    for (const [method, pairs] of Object.entries(groups)) {
      for (const pair of pairs.split(' ')) families.set(pair, { owner, method });
    }
  }
  const earlier = [];
  for (const [b, right] of ports) {
    for (const [a, left] of earlier) {
      const id = pairId(a, b);
      const old = original.get(id);
      const dependencies = old ? old.slice(6, 8) : [right.needs, left.needs];
      const reason = old
        ? old[8] === '–'
          ? 'Show private actions, inputs and frames.'
          : old[8]
        : 'No common cut is established. Bind the input, ownership and order of both observations.';
      records.set(id, {
        id,
        left: left.module,
        right: right.module,
        dependencies,
        reason,
        bounds: old && old[10] !== '–' ? old.slice(10, 12) : [left.bound, right.bound],
        ...(families.get(id) ?? { owner: '0476', method: 'unresolved' }),
        properties: register.properties[id]?.split(' ') ?? [],
        companions: register.companions[id]?.split(' ') ?? [],
      });
    }
    earlier.push([b, right]);
  }
  return records;
}

let pairs;
export function compositionRegister() {
  if (!pairs) {
    const coverage = read('0476-composition-coverage.guide.md');
    const ports = endpoints(read('0459-composition-assessment.guide.md'), coverage);
    const matrix = read('composition/pairs.tsv')
      .trimEnd()
      .split('\n')
      .slice(1)
      .map(line => line.split('\t'));
    const register = JSON.parse(coverage.match(/^```json\n([\s\S]*?)\n```$/m)[1]);
    pairs = pairRegister(ports, matrix, register);
  }
  return pairs;
}
