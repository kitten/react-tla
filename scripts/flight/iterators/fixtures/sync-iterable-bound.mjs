import assert from 'node:assert/strict';

const long = '$🍐'.repeat(342);
const scalars = { u: undefined, z: -0, s: '$é', t: long };
const wireScalars = { u: '$undefined', z: '$-0', s: '$$é' };
const orders = ['', 'u', 'zus', 'ab', 'aba', 'baa', 'ubuab', 'tata', 'efafe'];
const record = { x: 7 };
const model = (id, value) => Buffer.from(id.toString(16) + ':' + JSON.stringify(value) + '\n');

function profile(self, layout, order) {
  const keys = [...order];
  const inPrefix = key => !self && (['e', 'f'].includes(key) ||
    layout === 'homed' || (layout === 'mixed' && key === 'b'));
  const objects = [...new Set(keys.filter(key => !Object.hasOwn(scalars, key)))].sort();
  const prefix = objects.filter(inPrefix);
  const suffix = objects.filter(key => !inPrefix(key));
  const rows = [];
  let id = self ? 2 : 1;
  const def = (tag, body) => {
    const hex = (id++).toString(16);
    rows.push(Buffer.concat([Buffer.from(hex + ':' + tag + body.length.toString(16) + ','), body]));
    return '$' + hex;
  };
  const root = {};
  for (const key of prefix) {
    root[key] = key === 'e' ? def('o', Buffer.alloc(0)) :
      key === 'f' ? def('o', Buffer.from([0, 255, 10])) : record;
  }
  const homes = new Map(prefix.map(key => [key, '$0:' + key]));
  const slots = keys.map((key, index) => {
    if (key === 't') return def('T', Buffer.from(long));
    if (Object.hasOwn(wireScalars, key)) return wireScalars[key];
    if (homes.has(key)) return homes.get(key);
    if (self) homes.set(key, '$1:' + index);
    if (key === 'e') return def('o', Buffer.alloc(0));
    if (key === 'f') return def('o', Buffer.from([0, 255, 10]));
    return record;
  });
  if (self) rows.push(model(1, slots));
  root.sequence = self ? '$i1' : slots;
  root.alias = '$0:sequence';
  for (const key of suffix) root[key] = homes.get(key) ?? record;
  // A tail definition must follow the last yield/outline definition.
  root.tail = def('o', Buffer.from([10]));
  rows.push(model(0, root));

  const expected = keys.map((key, index) =>
    !self && suffix.includes(key) ? 'inline' + index : key);
  // Derive the model's identities from the ordered wire recipe, independently
  // of the expected partition above. Record literals are intentionally equal.
  const byPath = new Map(objects.map(key => ['$0:' + key, key]));
  const recipe = slots.map((slot, index) => {
    const key = keys[index];
    if (Object.hasOwn(scalars, key)) return key;
    if (typeof slot === 'string' && byPath.has(slot)) return byPath.get(slot);
    if (self) {
      byPath.set('$1:' + index, key);
      return key;
    }
    return 'inline' + index;
  });

  return {
    self, name: [self ? 'self' : 'distinct', layout, order || 'empty'].join('-'),
    rows, recipe, expected, keys,
    author() {
      const values = { ...scalars, a: { ...record }, b: { ...record },
        e: new Uint8Array(0), f: new Uint8Array([9, 0, 255, 10, 9]).subarray(1, 4) };
      const calls = [];
      let i = 0;
      const iterator = {
        [Symbol.iterator]() { calls.push('iterator'); return this; },
        next() {
          calls.push('next');
          return i < keys.length ? { done: false, value: values[keys[i++]] } :
            { done: true, value: 'UNENCODED_SYNC_RETURN' };
        },
      };
      const sequence = self ? iterator : {
        [Symbol.iterator]() { calls.push('factory'); return iterator; },
      };
      return {
        root: {
          ...Object.fromEntries(prefix.map(key => [key, values[key]])),
          sequence, alias: sequence,
          ...Object.fromEntries(suffix.map(key => [key, values[key]])),
          tail: new Uint8Array([10]),
        },
        calls,
        expectedCalls: [self ? 'iterator' : 'factory', 'iterator', ...Array(keys.length + 1).fill('next')],
      };
    },
    observe(value) {
      const { sequence, alias } = value;
      assertKeys(value, Object.keys(root));
      assert.equal(sequence, alias);
      inspect('tail', value.tail);
      const seen = new Map(objects.map(key => [key, value[key]]));
      for (const key of objects) inspect(key, value[key]);
      const read = (cursor, index) => {
        const result = cursor.next();
        if (index === keys.length) {
          assert.deepEqual(result, { done: true, value: undefined });
          return;
        }
        const key = keys[index];
        assert.equal(result.done, false);
        if (!self) assert.equal(sequence[index], result.value);
        if (Object.hasOwn(scalars, key)) {
          assert(Object.is(result.value, scalars[key]));
        } else {
          inspect(key, result.value);
          const role = expected[index];
          if (!seen.has(role)) seen.set(role, result.value);
          assert.equal(result.value, seen.get(role));
        }
      };
      if (self) {
        assert(!Array.isArray(sequence));
        assert.equal(sequence[Symbol.iterator](), sequence);
        for (let i = 0; i <= keys.length; i++) read(i === 0 ? sequence : alias, i);
        read(alias, keys.length);
      } else {
        assert.equal(Object.getPrototypeOf(sequence), Array.prototype);
        assertKeys(sequence, [...keys.map((_, i) => String(i)), 'length']);
        const first = sequence[Symbol.iterator]();
        const second = alias[Symbol.iterator]();
        assert.notEqual(first, second);
        // Advance both cursors in lockstep to check their independent positions.
        for (let i = 0; i <= keys.length; i++) {
          read(first, i);
          read(second, i);
        }
      }
      assert.equal(new Set(seen.values()).size, seen.size, 'distinct observation roles');
    },
  };
}

const assertKeys = (value, keys) => assert.deepEqual(Reflect.ownKeys(value), keys);
function inspect(key, value) {
  const bytes = { e: [], f: [0, 255, 10], tail: [10] }[key];
  if (bytes) {
    assert.equal(Object.getPrototypeOf(value), Uint8Array.prototype);
    assert.deepEqual([...value], bytes);
  } else {
    assert.equal(Object.getPrototypeOf(value), Object.prototype);
    assertKeys(value, ['x']);
    assert.equal(value.x, 7);
  }
}

export const boundProfiles = [
  ...orders.map(order => profile(true, 'outline', order)),
  ...orders.map(order => profile(false, 'homed', order)),
  ...orders.filter(order => /[ab]/.test(order)).map(order => profile(false, 'fresh', order)),
  ...orders.filter(order => order.includes('a') && order.includes('b'))
    .map(order => profile(false, 'mixed', order)),
];
