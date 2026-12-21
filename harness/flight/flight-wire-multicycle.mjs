import assert from 'node:assert/strict';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate, setTimeout } from 'node:timers/promises';

function* permutations(xs) {
  if (!xs.length) yield [];
  for (const x of xs) {
    for (const tail of permutations(xs.filter(y => y !== x))) yield [x, ...tail];
  }
}

export async function checkMulticycleRows({ renderToPipeableStream, createFromNodeStream, manifest }, walk) {
  const runs = [];
  for (const offRoot of [false, true]) {
    const home = { label: 'root' };
    for (const key of walk) {
      const leaf = { label: key, home };
      if (offRoot && key === 'left') leaf.side = new Map([['side', { label: 'side' }]]);
      home[key] = new Map([[key, leaf]]);
    }
    const authored = { home };
    const buffers = [];
    const errors = [];
    const sink = new Writable({ write(bytes, _, done) { buffers.push(Buffer.from(bytes)); done(); } });
    const produced = finished(sink);
    renderToPipeableStream(authored, {}, { onError: e => errors.push(e) }).pipe(sink);
    await produced;
    assert.deepEqual(errors, []);
    const bytes = Buffer.concat(buffers);
    const wire = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const rows = wire.match(/[^\n]+\n/g);
    assert.equal(rows.join(''), wire);
    const prelude = rows[0].startsWith(':N') ? rows.slice(0, 1) : [];
    const groups = new Map();
    const payloads = new Map();
    for (const row of rows.slice(prelude.length)) {
      const [, id, payload] = /^([a-f0-9]+):(.+)\n$/.exec(row);
      assert(!groups.has(id));
      groups.set(id, row);
      payloads.set(id, JSON.parse(payload));
    }
    const root = payloads.get('0');
    const mapID = token => /^\$Q([a-f0-9]+)$/.exec(token)[1];
    const left = mapID(root.home.left);
    const right = mapID(root.home.right);
    const [[, leaf]] = payloads.get(left);
    const side = offRoot ? mapID(leaf.side) : null;
    const ids = ['0', left, right, ...(offRoot ? [side] : [])];
    assert.equal(new Set(ids).size, groups.size);
    assert.equal(ids.length, groups.size);
    assert.deepEqual(root, { home: { label: 'root', left: root.home.left, right: root.home.right } });
    assert.deepEqual(payloads.get(left), [['left', { label: 'left', home: '$0:home',
      ...(offRoot ? { side: leaf.side } : {}) }]]);
    assert.deepEqual(payloads.get(right), [['right', { label: 'right', home: '$0:home' }]]);
    if (offRoot) assert.deepEqual(payloads.get(side), [['side', { label: 'side' }]]);
    const producer = [...groups.keys()].map(id => ['root', 'left', 'right', 'side'][ids.indexOf(id)]);
    assert.equal(producer.at(-1), 'root');
    assert.deepEqual(producer.filter(key => key === 'left' || key === 'right'), walk);
    const observe = value => {
      assert.deepEqual(value, authored);
      const l = value.home.left.get('left');
      const r = value.home.right.get('right');
      assert.equal(l.home, value.home);
      assert.equal(r.home, value.home);
      assert.notEqual(l, r);
      assert.notEqual(value.home.left, value.home.right);
    };
    const original = new PassThrough();
    const originalResult = Promise.resolve(createFromNodeStream(original, manifest));
    original.end(bytes);
    observe(await originalResult);
    const schedules = [];
    for (const order of permutations(ids)) for (let demand = 0; demand <= ids.length + 1; demand++) {
      const input = new PassThrough();
      const handle = createFromNodeStream(input, manifest);
      let value, failure, snapshot, job;
      const read = () => {
        job = Promise.resolve(handle).then(result => {
          value = result;
          snapshot = { delivered, sideReady: offRoot ? result.home.left.get('left').side instanceof Map : null };
        }).catch(error => { failure = error; });
      };
      let delivered = 0;
      const checkpoint = async () => {
        await setImmediate();
        if (failure) throw failure;
        if (snapshot && !offRoot) {
          assert.equal(snapshot.delivered, ids.length);
          observe(value);
        }
      };
      for (const row of prelude) input.write(row);
      for (const id of order) {
        if (delivered === demand) { read(); await checkpoint(); }
        const row = Buffer.from(groups.get(id));
        input.write(row.subarray(0, -1));
        const before = snapshot;
        await checkpoint();
        assert.equal(snapshot, before);
        delivered++;
        input.write(row.subarray(-1));
        await checkpoint();
      }
      if (demand === ids.length) { read(); await checkpoint(); }
      if (job) {
        assert(snapshot, 'all requested rows must drain before EOF');
        observe(value);
      }
      input.end();
      await finished(input);
      if (!job) { read(); await checkpoint(); }
      assert(snapshot, 'retained rows must drain on post-EOF demand');
      await job;
      observe(value);
      schedules.push({ order, demand, snapshot });
    }
    if (offRoot) {
      const delayed = schedules.filter(s => s.demand === 1 &&
        s.order.join() === ['0', left, right, side].join());
      assert.equal(delayed.length, 1);
      assert.deepEqual(delayed[0].snapshot, { delivered: 3, sideReady: false });
      const retained = schedules.find(s => s.demand === ids.length &&
        s.order.join() === delayed[0].order.join());
      assert.deepEqual(retained.snapshot, { delivered: 4, sideReady: true });
    }
    runs.push({ offRoot, rows, producer, schedules });
  }
  return runs;
}

export async function checkDeferredPath({ renderToPipeableStream, createFromNodeStream, manifest }, cyclic = false) {
  const map = new Map([['entry', { label: 'value' }]]);
  if (cyclic) map.get('entry').alias = map;
  const model = { anchor: Promise.resolve({ map }), reader: Promise.resolve(cyclic ? map : { alias: map }) };
  const buffers = [];
  const errors = [];
  const sink = new Writable({ write(bytes, _, done) { buffers.push(Buffer.from(bytes)); done(); } });
  const produced = finished(sink);
  renderToPipeableStream(model, {}, { onError: e => errors.push(e) }).pipe(sink);
  await produced;
  assert.deepEqual(errors, []);
  const bytes = Buffer.concat(buffers);
  const wire = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const rows = wire.match(/[^\n]+\n/g);
  assert.equal(rows.join(''), wire);
  const prelude = rows[0].startsWith(':N') ? rows.slice(0, 1) : [];
  const groups = new Map();
  const timing = new Map();
  for (const row of rows.slice(prelude.length)) {
    const [, id, payload] = /^([a-f0-9]+):(.+)\n$/.exec(row);
    assert(!groups.has(id));
    if (payload.startsWith('D')) {
      const info = JSON.parse(payload.slice(1));
      assert.deepEqual(Object.keys(info), ['time']);
      assert.equal(typeof info.time, 'number');
      timing.set(id, (timing.get(id) ?? '') + row);
      continue;
    }
    groups.set(id, { row: (timing.get(id) ?? '') + row, value: JSON.parse(payload) });
    timing.delete(id);
  }
  assert.equal(timing.size, 0);
  const root = groups.get('0').value;
  const promiseID = token => /^\$@([a-f0-9]+)$/.exec(token)[1];
  const anchor = promiseID(root.anchor);
  const reader = promiseID(root.reader);
  const writer = /^\$Q([a-f0-9]+)$/.exec(groups.get(anchor).value.map)[1];
  assert.equal(cyclic ? groups.get(reader).value : groups.get(reader).value.alias, '$' + anchor + ':map');
  assert.deepEqual(groups.get(writer).value, [['entry', {
    label: 'value', ...(cyclic ? { alias: '$' + anchor + ':map' } : {}),
  }]]);
  const ids = ['0', anchor, reader, writer];
  assert.equal(new Set(ids).size, groups.size);
  assert.equal(groups.size, ids.length);

  const observe = ([a, r]) => {
    if (!cyclic) {
      assert.deepEqual(a.map, map);
      assert.equal(r.alias, a.map);
      return null;
    }
    assert(a.map instanceof Map);
    assert.deepEqual([...a.map.keys()], ['entry']);
    const entry = a.map.get('entry');
    assert.equal(entry.label, 'value');
    assert(entry.alias === null || entry.alias === a.map);
    assert.equal(r, a.map);
    return entry.alias === a.map;
  };
  const original = new PassThrough();
  const originalResult = Promise.resolve(createFromNodeStream(original, manifest))
    .then(rootValue => Promise.all([rootValue.anchor, rootValue.reader]));
  original.end(bytes);
  const originalAlias = observe(await originalResult);
  async function replay(order, afterRows) {
    const input = new PassThrough();
    let anchorAt, readerAt, delivered = 0;
    const result = Promise.resolve(createFromNodeStream(input, manifest)).then(rootValue =>
      Promise.all([
        Promise.resolve(rootValue.anchor).then(value => { anchorAt = delivered; return value; }),
        Promise.resolve(rootValue.reader).then(value => { readerAt = delivered; return value; }),
      ]));
    let failure;
    result.catch(error => { failure = error; });
    for (const row of prelude) input.write(row);
    for (const id of order) {
      // React arms markIOStarted when it creates the response. Keep promise
      // continuations observable between rows without racing that timer.
      if (delivered === afterRows) await setTimeout(0);
      delivered++;
      input.write(groups.get(id).row);
      await new Promise(resolve => process.nextTick(resolve));
      if (failure) throw failure;
      if (readerAt !== undefined) {
        assert(ids.every(dep => order.indexOf(dep) < readerAt));
        assert(anchorAt <= readerAt);
      }
    }
    assert.equal(readerAt, ids.length);
    const completed = await result;
    input.end();
    await finished(input);
    const entryAlias = observe(completed);
    return { order, anchorAt, readerAt, entryAlias };
  }
  const schedules = [];
  for (const order of permutations(ids)) schedules.push(await replay(order));
  const timerCuts = [];
  if (cyclic) {
    for (let afterRows = 0; afterRows < ids.length; afterRows++) {
      const delayed = [];
      for (const order of permutations(ids)) delayed.push(await replay(order, afterRows));
      timerCuts.push({ afterRows, schedules: delayed });
    }
    const aliasFor = order => schedules.find(s => s.order.join() === order.join()).entryAlias;
    assert.equal(aliasFor(['0', writer, anchor, reader]), false);
    assert.equal(aliasFor(['0', anchor, writer, reader]), true);
  }
  return { rows, wireBase64: bytes.toString('base64'), anchor, reader, writer, originalAlias, schedules, timerCuts };
}
