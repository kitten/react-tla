import assert from 'node:assert/strict';

export const kinds = [
  [ArrayBuffer, 'A'], [Int8Array, 'O'], [Uint8Array, 'o'],
  [Uint8ClampedArray, 'U'], [Int16Array, 'S'], [Uint16Array, 's'],
  [Int32Array, 'L'], [Uint32Array, 'l'], [Float32Array, 'G'],
  [Float64Array, 'g'], [BigInt64Array, 'M'], [BigUint64Array, 'm'], [DataView, 'V'],
];
const size = 16;
const payload = [10, 255, 44, 58, 0, 1, 128, 7, 8, 9, 10, 11, 12, 13, 14, 15];
export const cases = kinds.flatMap(([Kind, tag]) => ['root', 'direct', 'nested'].flatMap(shape => [false, true].flatMap(reverseMap =>
    [false, true].flatMap(reverseSet => [[1, 2, 3], [2, 1, 3]].map(order =>
      ({ Kind, tag, shape, reverseMap, reverseSet, order }))))));

export function author({ Kind, tag, shape, reverseMap, reverseSet }) {
  const binary = new Map();
  const width = Kind.BYTES_PER_ELEMENT ?? 1;
  function window(changed, backing) {
    const bytes = Buffer.from(payload);
    if (changed) bytes[0] = 9;
    new Uint8Array(backing, width, size).set(bytes);
    const leaf = Kind === ArrayBuffer ? Uint8Array.from(bytes).buffer :
      new Kind(backing, width, size / width);
    binary.set(leaf, { tag, bytes });
    return leaf;
  }
  const backing = new ArrayBuffer(2 * width + size);
  new Uint8Array(backing).fill(238);
  const other = backing.slice(0);
  const a = window(false, backing);
  const b = window(false, backing);
  const c = window(true, other);
  const nested = shape === 'nested';
  const pairs = [[a, nested ? new Set([{ branch: [c] }]) : c], [b, 'second']];
  const members = [b, a, nested ? { branch: [c] } : c];
  if (reverseMap) pairs.reverse();
  if (reverseSet) members.reverse();
  const map = new Map(pairs);
  const set = new Set(members);
  const tasks = Array.from({ length: 3 }, () => Promise.withResolvers());
  const [p, q, aliases] = tasks.map(task => task.promise);
  const root = { p, q, aliases, again: p };
  if (shape === 'root') root.anchor = [{ a }, [b], { tail: [c] }];
  const results = [{ holder: [map], path: { a, c } }, { holder: { set }, path: [b, c] },
    { copies: [set, { map }], path: [a, b, c] }];
  return { binary, root, tasks, results };
}

const hex = id => id.toString(16);

// Recipe for the bounded fragment. Homes are installed by registered parent
// descent, including the synthetic list and pair slots, before dispatch.
export function recipe({ binary, root, tasks, results }, order) {
  const handles = new Map(tasks.map(({ promise }, index) => [promise, index + 1]));
  const homes = new Map();
  const rows = [];
  let next = 4;
  let needs;
  function reference(id, path = '', marker = '') {
    needs.add(id);
    return '$' + marker + hex(id) + path;
  }
  function walk(value, id, path) {
    if (typeof value !== 'object' || value === null) return value;
    if (handles.has(value)) return '$@' + hex(handles.get(value));
    if (homes.has(value)) {
      const home = homes.get(value);
      assert.notEqual(home.id, id, 'no reads from an open row');
      return reference(home.id, home.path);
    }
    homes.set(value, { id, path });
    if (binary.has(value)) {
      const { tag, bytes } = binary.get(value);
      const leaf = next++;
      rows.push({ id: leaf, needs: [], binary: true, bytes: Buffer.concat([
        Buffer.from(hex(leaf) + ':' + tag + hex(bytes.length) + ','), bytes,
      ]) });
      return reference(leaf);
    }
    if (value instanceof Map || value instanceof Set) {
      const list = next++;
      model(list, [...value]);
      return reference(list, '', value instanceof Map ? 'Q' : 'W');
    }
    const children = Object.entries(value).map(([key, child]) =>
      [key, walk(child, id, path + ':' + key)]);
    return Array.isArray(value) ? children.map(([, child]) => child) :
      Object.fromEntries(children);
  }
  function model(id, value) {
    assert(Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype);
    const parentNeeds = needs;
    needs = new Set();
    const data = walk(value, id, '');
    rows.push({ id, needs: [...needs], bytes: Buffer.from(hex(id) + ':' + JSON.stringify(data) + '\n') });
    needs = parentNeeds;
  }
  const phases = [0, ...order].map(id => {
    const start = rows.length;
    model(id, id === 0 ? root : results[id - 1]);
    return rows.slice(start);
  });
  const positions = new Map();
  rows.forEach(({ id, needs }, index) => {
    assert(!positions.has(id));
    for (const dependency of needs) assert(positions.has(dependency));
    positions.set(id, index + 1);
  });
  for (const leaf of binary.keys()) assert(homes.get(leaf)?.path);
  for (const collection of [results[0].holder[0], results[1].holder.set]) {
    const home = homes.get(collection);
    assert([1, 2].includes(home.id) && home.path.startsWith(':holder:'));
  }
  return { phases, rows, positions };
}
