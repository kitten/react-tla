import assert from 'node:assert/strict';

const text = 'λ'.repeat(1024);
const bytes = Buffer.from([10, 255, 44, 58, 0, 1, 128, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

const writerOrders = [['a', 'b'], ['b', 'a']];
export const cases = [false, true].flatMap(rootArrays =>
  [false, true].flatMap(rootHandles =>
    [Uint8Array, DataView].flatMap(Kind =>
      writerOrders.map(order => ({ rootArrays, rootHandles, Kind, order })))));
cases.push(...writerOrders.map(order => ({
  rootArrays: false, rootHandles: false, Kind: Uint8Array, order, keyFirst: true,
})));

export function author({ rootArrays, rootHandles, Kind, keyFirst }) {
  const names = ['a', 'b', 'alias', 'h', 'i'];
  const tasks = Object.fromEntries(names.map(name => [name, Promise.withResolvers()]));
  const { a, b, alias, h, i } = Object.fromEntries(names.map(name => [name, tasks[name].promise]));
  const x = [7];
  const y = [7];
  const backing = new Uint8Array(22).fill(238);
  backing.set(bytes, 3);
  const window = new Kind(backing.buffer, 3, 16);
  const set = new Set([y, x, h, i, text]);
  const memberPairs = [['set', set], [x, window], [y, undefined]];
  const keyPairs = [[h, 'first'], [i, 'second']];
  const map = new Map(keyFirst ? [...keyPairs, ...memberPairs] : [...memberPairs, ...keyPairs]);
  const root = { a, b, alias, ...(rootArrays && { x, y }), ...(rootHandles && { h, i }) };
  const marker = [8];
  const results = {
    a: { map }, b: { set, marker }, alias: { map, set, x, y, h, i, marker },
    h: { value: 'equal' }, i: { value: 'equal' },
  };
  return { root, tasks, results };
}

const hex = id => id.toString(16);
const ref = (id, path = '') => '$' + hex(id) + path;
const handle = id => '$@' + hex(id);

export function recipe({ rootArrays, rootHandles, Kind, order, keyFirst }) {
  // Assign IDs in reservation order, then place rows in append order.
  const aFirst = order[0] === 'a';
  let next = 4;
  let h, i;
  if (rootHandles) {
    h = next++;
    i = next++;
  }
  const earlyMap = aFirst ? next++ : null;
  if (!rootHandles && aFirst && keyFirst) {
    h = next++;
    i = next++;
  }
  const set = next++;
  if (h === undefined) {
    h = next++;
    i = next++;
  }
  const unicode = next++;
  const map = earlyMap ?? next++;
  const binary = next++;
  const ids = { root: 0, a: 1, b: 2, alias: 3, h, i };
  const x = rootArrays ? ref(0, ':x') : ref(set, ':1');
  const y = rootArrays ? ref(0, ':y') : ref(set, ':0');
  const setHome = aFirst ? ref(map, keyFirst ? ':2:1' : ':0:1') : ref(2, ':set');
  const mapHome = ref(1, ':map');
  function references(value) {
    if (value && typeof value === 'object') return Object.values(value).flatMap(references);
    if (typeof value !== 'string') return [];
    const match = /^\$[QW]?([0-9a-f]+)(?::|$)/.exec(value);
    return match ? [parseInt(match[1], 16)] : [];
  }
  const model = (id, value) => ({
    id, needs: [...new Set(references(value))],
    bytes: Buffer.from(hex(id) + ':' + JSON.stringify(value) + '\n'),
  });
  const raw = (id, tag, payload) => ({
    id, needs: [], eager: tag !== 'T',
    bytes: Buffer.concat([Buffer.from(hex(id) + ':' + tag + hex(payload.length) + ','), payload]),
  });
  const setRows = [
    raw(unicode, 'T', Buffer.from(text)),
    model(set, [rootArrays ? y : [7], rootArrays ? x : [7], handle(h), handle(i), ref(unicode)]),
  ];
  const memberPairs = [['set', aFirst ? '$W' + hex(set) : setHome], [x, ref(binary)], [y, '$undefined']];
  const keyPairs = [[handle(h), 'first'], [handle(i), 'second']];
  const mapRows = [
    raw(binary, Kind === DataView ? 'V' : 'o', bytes),
    model(map, keyFirst ? [...keyPairs, ...memberPairs] : [...memberPairs, ...keyPairs]),
    model(1, { map: '$Q' + hex(map) }),
  ];
  const b = model(2, { set: aFirst ? setHome : '$W' + hex(set), marker: [8] });
  const phases = [
    { role: 'root', rows: [model(0, {
      a: handle(1), b: handle(2), alias: handle(3),
      ...(rootArrays && { x: [7], y: [7] }),
      ...(rootHandles && { h: handle(h), i: handle(i) }),
    })] },
    ...(aFirst ? [{ role: 'a', rows: [...setRows, ...mapRows] }, { role: 'b', rows: [b] }] :
      [{ role: 'b', rows: [...setRows, b] }, { role: 'a', rows: mapRows }]),
    { role: 'alias', rows: [model(3, { map: mapHome, set: setHome, x, y, h: handle(h), i: handle(i), marker: ref(2, ':marker') })] },
    { role: 'h', rows: [model(h, { value: 'equal' })] },
    { role: 'i', rows: [model(i, { value: 'equal' })] },
  ];
  const rows = phases.flatMap(phase => phase.rows);
  const positions = new Map();
  rows.forEach(({ id, needs }, index) => {
    assert(!positions.has(id));
    for (const need of needs) assert(positions.has(need), 'strong reads are backward');
    positions.set(id, index + 1);
  });
  return { phases, rows, positions, ids, setHome, map, set };
}
