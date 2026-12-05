import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';

function* orders(rows) {
  if (!rows.length) yield [];
  for (const [i, row] of rows.entries()) {
    for (const tail of orders(rows.filter((_, j) => i !== j))) yield [row, ...tail];
  }
}

export async function checkCyclicRows({ renderToPipeableStream, createFromNodeStream, manifest }) {
  const cases = [];
  for (const maps of [1, 2, 3]) {
    const home = { label: '$🍐' };
    const leaf = { label: 'leaf', home };
    let item = leaf;
    for (let i = maps - 1; i >= 0; i--) item = { link: new Map([[String(i), item]]) };
    const authored = { home };
    // Close the cycle through an independently anchored inline slot, not
    // through any of the slots being backpatched.
    home.link = item.link;
    const errors = [];
    const buffers = [];
    const sink = new Writable({ write(bytes, _, done) { buffers.push(Buffer.from(bytes)); done(); } });
    const produced = finished(sink);
    renderToPipeableStream(authored, {}, { onError: e => errors.push(e) }).pipe(sink);
    await produced;
    assert.deepEqual(errors, []);
    const bytes = Buffer.concat(buffers);
    const wire = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const rows = wire.match(/[^\n]+\n/g);
    assert.equal(rows.join(''), wire);
    const prelude = rows.filter(r => /^:N/.test(r));
    assert(prelude.length <= 1);
    const groups = new Map();
    const payloads = new Map();
    for (const row of rows.slice(prelude.length)) {
      const [, id, payload] = /^([a-f0-9]+):(.+)\n$/.exec(row);
      assert(!groups.has(id), 'duplicate model row');
      groups.set(id, row);
      payloads.set(id, JSON.parse(payload));
    }
    assert.equal(groups.size, maps + 1);
    assert.equal(payloads.size, groups.size);
    const ids = ['0'];
    const mapRef = token => /^\$Q([a-f0-9]+)$/.exec(token)[1];
    const root = payloads.get('0');
    assert.deepEqual(root, { home: { label: '$$🍐', link: root.home.link } });
    let next = mapRef(root.home.link);
    for (let i = 0; i < maps; i++) {
      ids.push(next);
      const [[key, value]] = payloads.get(next);
      assert.equal(key, String(i));
      assert.deepEqual(payloads.get(next), [[key, value]]);
      if (i + 1 === maps) assert.deepEqual(value, { label: 'leaf', home: '$0:home' });
      else {
        assert.deepEqual(value, { link: value.link });
        next = mapRef(value.link);
      }
    }
    assert.equal(new Set(ids).size, groups.size);
    function observe(result) {
      const seen = [result, result.home];
      let node = result.home;
      assert.deepEqual(Object.keys(result), ['home']);
      assert.deepEqual(Object.keys(node), ['label', 'link']);
      for (let i = 0; i < maps; i++) {
        assert(node.link instanceof Map);
        assert.deepEqual([...node.link.keys()], [String(i)]);
        seen.push(node.link);
        node = node.link.get(String(i));
        seen.push(node);
        assert.deepEqual(Object.keys(node), i + 1 === maps ? ['label', 'home'] : ['link']);
      }
      assert.equal(result.home.label, '$🍐');
      assert.equal(node.label, 'leaf');
      assert.equal(new Set(seen).size, seen.length);
      assert.equal(node.home, result.home);
      assert.deepEqual(result, authored);
    }
    const schedules = [];
    for (const order of orders(ids)) for (let demand = 0; demand <= order.length + 1; demand++) {
      const stream = new PassThrough();
      const handle = createFromNodeStream(stream, manifest);
      let seen = false;
      let result;
      let failure;
      const run = () => {
        result = Promise.resolve(handle).then(value => {
          observe(value);
          seen = true;
        }).catch(error => { failure = error; });
      };
      const checkpoint = async expected => {
        await setImmediate();
        if (failure) throw failure;
        assert.equal(seen, expected);
      };
      for (const row of prelude) stream.write(row);
      for (let i = 0; i <= order.length; i++) {
        if (i === demand) {
          run();
          await checkpoint(i === order.length);
        }
        if (i === order.length) break;
        const row = Buffer.from(groups.get(order[i]));
        stream.write(row.subarray(0, -1));
        await checkpoint(false);
        stream.write(row.subarray(-1));
        await checkpoint(i + 1 === order.length && demand <= i);
      }
      // EOF cannot repair holes. Also test first demand after EOF, when
      // all successful rows were retained without an observer.
      assert.equal(seen, demand <= order.length);
      stream.end();
      await finished(stream);
      if (demand > order.length) {
        run();
        await checkpoint(true);
      }
      await result;
      schedules.push({ order, demand });
    }
    // Also decode original server bytes without the logical-row scheduler.
    const stream = new PassThrough();
    const result = Promise.resolve(createFromNodeStream(stream, manifest));
    stream.end(bytes);
    observe(await result);
    cases.push({ maps, rows, schedules });
  }
  return cases;
}
