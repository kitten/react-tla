import assert from 'node:assert/strict';

// Check the fixture program before comparing runs or reducing words to a TLA+ set.
// A schedule lost in every build cannot be detected by comparing those builds.
export function checkWireCapture(capture, target, mode, order) {
  assert.equal(capture.target, target);
  assert.equal(capture.mode, mode);
  assert.deepEqual(capture.authored, ['$🍐', 'left', '$right']);
  const live = order === 'forward' ? ['live-root-left-right', [0, 1, 2]] : ['live-root-right-left', [0, 2, 1]];
  const schedules = [live, ['root-right-left', [0, 2, 1]], ['right-root-left', [2, 0, 1]]];
  assert.deepEqual(capture.observations.map(o => o.name), schedules.map(([name]) => name));
  for (const [index, { name, steps }] of capture.observations.entries()) {
    const expected = [['root', 0]];
    for (const slot of schedules[index][1]) {
      expected.push(['fragment', slot], ['fragment', slot], ['fragment', slot], ['feed', slot]);
      if (slot === 0) expected.push(['demand', 1], ['demand', 2]);
    }
    expected.push(['end', 0]);
    assert.deepEqual(steps.map(s => [s.kind, s.slot]), expected, name);
    const delivered = new Set();
    for (const [i, step] of steps.entries()) {
      if (step.kind === 'feed') delivered.add(step.slot);
      // The TLA+ projection renames the Unicode label to "$pear".
      assert.equal(step.label, delivered.has(0) ? capture.authored[0] : '', name);
      assert.equal(typeof step.closed, 'boolean', name);
      assert.equal(step.branches.length, 2, name);
      if (target === 'pin') {
        assert.equal(step.stages.length, 3, name);
        for (const slot of [0, 1, 2]) {
          const observed = step.stages[slot];
          const prior = steps[i - 1];
          if (step.kind === 'fragment' && (delivered.has(slot) ||
              (prior.kind === 'fragment' && prior.slot === step.slot))) {
            const previous = prior.stages[slot];
            const initialized = mode === 'development' && delivered.has(slot) && !delivered.has(0) &&
              previous === 'resolved_model' && observed === 'fulfilled';
            if (!initialized) assert.equal(observed, previous, name);
          }
          if (delivered.has(0)) assert.equal(observed, delivered.has(slot) ? 'fulfilled' : 'pending', name);
          // Profiling can initialize a retained child before its first root read.
          else if (delivered.has(slot)) {
            assert(observed === 'resolved_model' || (mode === 'development' && observed === 'fulfilled'), name);
          } else if (mode === 'development' && step.kind === 'fragment' && step.slot === slot && slot !== 0) {
            // The preceding debug attachment can already reserve the data chunk.
            assert(observed === 'absent' || observed === 'pending', name);
          } else assert.equal(observed, slot === 0 ? 'pending' : 'absent', name);
        }
      }
    }
  }
}

// These observations belong to the live adapter. Check them before the
// projection drops row bytes, profiling events and renderer snapshots.
export function checkWireReceipts({ mode, authored, ids, rows, observations, settleOrder, serverProbes }, target, order) {
  assert.deepEqual(settleOrder, order === 'forward' ? [1, 2] : [2, 1]);
  assert.equal(ids.length, 3);
  assert.equal(ids[0], 0);
  assert.equal(new Set(ids).size, 3);
  assert(ids.every(id => Number.isSafeInteger(id) && id >= 0));
  const data = new Map();
  const attachments = [];
  const clientRows = new Map(ids.map(id => [id, []]));
  for (const { id, line, body } of rows) {
    assert.equal(line, (id === null ? '' : id.toString(16)) + ':' + body + '\n');
    if (id === null) {
      assert.equal(data.size, 0);
      assert.match(body, /^N/);
      continue;
    }
    assert(ids.includes(id) && !data.has(id));
    if (/^D"\$[a-f0-9]+"$/.test(body)) {
      assert.equal(mode, 'development');
      clientRows.get(id).push(['row', id, 68, body.slice(1)]);
      attachments.push(id);
      continue;
    }
    assert(attachments.every(value => value === id));
    attachments.length = 0;
    clientRows.get(id).push(['row', id, 0, body]);
    data.set(id, body);
  }
  assert.equal(attachments.length, 0);
  assert.deepEqual([...data.keys()], [0, ...settleOrder.map(slot => ids[slot])]);
  assert.deepEqual(JSON.parse(data.get(0)), {
    label: '$' + authored[0], branches: ids.slice(1).map(id => '$@' + id.toString(16)),
  });
  for (const slot of [1, 2]) {
    const value = authored[slot];
    assert.equal(JSON.parse(data.get(ids[slot])), value.startsWith('$') ? '$' + value : value);
  }
  if (target === 'pin') {
    // Publishing the root requires both promise reservations.
    assert.deepEqual(serverProbes.filter(e => e[0] === 'new' || e[0] === 'model'), [
      ...ids.map(id => ['new', id]), ...[...data].map(([id, body]) => ['model', id, body]),
    ]);
  } else assert.deepEqual(serverProbes, []);
  for (const [index, { steps, probes, finalHTML, commitHistory }] of observations.entries()) {
    const delivered = new Set();
    for (const step of steps) {
      if (step.kind === 'feed') delivered.add(step.slot);
      const branches = [1, 2].map(slot => delivered.has(slot)
        ? '<span>' + authored[slot] + '</span>' : '<i>pending-' + slot + '</i>');
      const html = delivered.has(0) ? '<main><h1>' + authored[0] + '</h1>' + branches.join('') + '</main>' : '';
      assert.equal(step.html, html);
    }
    assert.equal(finalHTML, steps.at(-1).html);
    assert.equal(commitHistory, index === 0 ? settleOrder.join(',') : null);
    if (target === 'pin') {
      assert.deepEqual(probes.filter(e => e[0] === 'row' || e[0] === 'close'), [
        ...[...delivered].flatMap(slot => clientRows.get(ids[slot])), ['close'],
      ]);
    } else assert.deepEqual(probes, []);
  }
}

const event = (kind, slot = 0, value = '') => ({ kind, slot, value });
const serverNames = ['plain-late-pipe', 'retry-same-slot', 'out-of-order-settle', 'abort-pending'];

export function checkServerCapture(cases, target, mode) {
  assert.deepEqual(cases.map(c => c.name), serverNames);
  const root = [event('value', 0, 'root'), event('emit', 0, 'root')];
  const reserved = [event('reserve', 1), event('reserve', 2), ...root];
  const end = event('end');
  const plain = [...root, end];
  const rejection = [event('error', 2, 'err'), event('emit', 2, 'err')];
  const success = [event('value', 1, 'done'), event('emit', 1, 'done')];
  // Both pending children must be cancelled. Their aliases use delivery order.
  const aliases = cases[3].word.slice(5, 7);
  assert.deepEqual([...aliases].sort((a, b) => a.slot - b.slot), [event('emit', 1), event('emit', 2)]);
  const aborted = [...reserved, event('abort'), ...aliases, end];
  const words = [plain, plain, [...reserved, ...rejection, ...success, end], aborted];
  const retry = [event('suspend'), event('ping'), event('attempt')];
  const work = [
    [event('attempt'), ...plain],
    [event('attempt'), ...retry, ...retry, ...plain],
    [event('attempt'), ...reserved, ...rejection, event('ping', 1), event('attempt', 1), ...success, end],
    [event('attempt'), ...aborted],
  ];
  for (const [i, fixture] of cases.entries()) {
    assert.equal(fixture.target, target);
    assert.equal(fixture.mode, mode);
    assert.deepEqual(fixture.word, words[i], fixture.name);
    assert.deepEqual(fixture.work, target === 'pin' ? work[i] : [], fixture.name);
  }
}

// A row's address is in row.slot. The top-level slot is used for reads.
const step = (kind, slot = 0, row) => [kind, slot, row];
const binary = row => [step('prefix', 0, row), step('continue'), step('continue'), step('last', 0, row)];
const string = row => step('string', 0, row);
const escaped = { kind: 'escaped', slot: 0, value: '$🍐', ref: 0 };
const reference = { kind: 'reference', slot: 0, value: '', ref: 1 };
const child = { kind: 'model', slot: 1, value: 'child', ref: 0 };
const rejection = { kind: 'error', slot: 1, value: 'fixture-error', ref: 0 };
const readRoot = step('read');
const readChild = step('read', 1);
const end = step('end');
const clientPrograms = new Map([
  ['binary-eager-escape', [readRoot, ...binary(escaped), end]],
  ['string-lazy-escape', [string(escaped), end, readRoot]],
  ['binary-eager-child', [readRoot, ...binary(reference), readChild, ...binary(child), end]],
  ['string-lazy-child', [string(reference), string(child), end, readRoot, readChild]],
  ['string-rejected-child', [readRoot, string(reference), readChild, string(rejection), end]],
  ['binary-missing-pending-child', [readRoot, ...binary(reference), readChild, end]],
  ['string-missing-late-child', [string(reference), end, readRoot, readChild]],
]);

export function checkClientCapture(fixtures, target, mode) {
  assert.deepEqual(fixtures.map(f => f.name), [...clientPrograms.keys()]);
  for (const fixture of fixtures) {
    const { name, word, initialStages } = fixture;
    assert.equal(fixture.target, target);
    assert.equal(fixture.mode, mode);
    assert.deepEqual(word.map(s => [s.kind, s.slot, s.row]), clientPrograms.get(name), name);
    if (target === 'pin') assert.equal(initialStages.length, 2, name);
    for (const [index, checkpoint] of word.entries()) {
      assert.equal(checkpoint.results.length, 2, name);
      for (const result of checkpoint.results) {
        assert(result.ref === 0 || result.ref === 1, name);
        assert(['', '$🍐', 'child', 'fixture-error'].includes(result.value), name);
      }
      // The public replay drops these steps, including in both release builds.
      if (checkpoint.kind === 'prefix' || checkpoint.kind === 'continue') {
        assert.deepEqual(checkpoint.results, word[index - 1].results, name);
      }
      if (target === 'pin') assert.equal(checkpoint.stages.length, 2, name);
    }
  }
}

// Count only permutations of the actual model row IDs. A timing attachment
// travels with its row. The final demand position is after EOF.
export function checkRowSchedules({ rows, schedules }, size, withDemand = true) {
  const model = new Map();
  for (const row of rows) {
    if (row.startsWith(':N') || /^[a-f0-9]+:D/.test(row)) continue;
    const [, id, payload] = /^([a-f0-9]+):(.+)\n$/.exec(row);
    assert(!model.has(id));
    model.set(id, JSON.parse(payload));
  }
  const ids = [...model.keys()];
  assert.equal(ids.length, size);
  assert(ids.includes('0'));
  const sorted = [...ids].sort();
  const seen = new Set();
  for (const { order, demand } of schedules) {
    assert(Array.isArray(order));
    assert.deepEqual([...order].sort(), sorted);
    if (withDemand) assert(Number.isInteger(demand) && demand >= 0 && demand <= size + 1);
    else assert.equal(demand, undefined);
    seen.add(JSON.stringify([order, demand]));
  }
  const permutations = ids.reduce((count, _, i) => count * (i + 1), 1);
  assert.equal(seen.size, permutations * (withDemand ? size + 2 : 1));
  assert.equal(schedules.length, seen.size);
  return model;
}

export function checkDeferredSchedules(group, cyclic, timing = false) {
  const { anchor, reader, writer, originalAlias, wireBase64, rows, schedules } = group;
  const model = checkRowSchedules(group, 4, false);
  assert.deepEqual([...model.keys()].sort(), ['0', anchor, reader, writer].sort());
  assert.deepEqual(model.get('0'), { anchor: '$@' + anchor, reader: '$@' + reader });
  assert.equal(model.get(anchor).map, '$Q' + writer);
  const path = '$' + anchor + ':map';
  assert.deepEqual(model.get(reader), cyclic ? path : { alias: path });
  assert.deepEqual(model.get(writer), [['entry', { label: 'value', ...(cyclic ? { alias: path } : {}) }]]);
  assert.equal(Buffer.from(rows.join('')).toString('base64'), wireBase64);
  assert.equal(originalAlias, cyclic ? false : null);
  const attached = [];
  const delivered = new Set();
  for (const [index, row] of rows.entries()) {
    if (row.startsWith(':N')) {
      assert.equal(index, 0);
      assert(Number.isFinite(JSON.parse(row.slice(2))));
      continue;
    }
    const [, id, payload] = /^([a-f0-9]+):(.+)\n$/.exec(row);
    assert(!delivered.has(id), 'A timing attachment must precede its model row');
    if (payload.startsWith('D')) {
      const info = JSON.parse(payload.slice(1));
      assert.deepEqual(Object.keys(info), ['time']);
      assert(Number.isFinite(info.time));
      attached.push(id);
    } else delivered.add(id);
  }
  assert.deepEqual(attached.sort(), timing ? [anchor, reader].sort() : []);
  function checkDelivery({ order, anchorAt, readerAt, entryAlias }, afterRows) {
    const demanded = Math.max(order.indexOf('0'), order.indexOf(anchor));
    const written = order.indexOf(writer);
    assert.equal(anchorAt, Math.max(demanded, written) + 1);
    assert.equal(readerAt, 4);
    // A timing attachment can subscribe to the anchor or its reader before
    // root delivery. The public promise callbacks still wait for the root.
    const subscribed = attached.map(id => order.indexOf(id)).filter(i => i >= afterRows);
    const read = Math.min(demanded, ...subscribed);
    assert.equal(entryAlias, cyclic ? written > Math.max(order.indexOf(anchor), read) : null);
  }
  for (const schedule of schedules) checkDelivery(schedule, 4);
  assert.deepEqual(group.timerCuts.map(cut => cut.afterRows), cyclic ? [0, 1, 2, 3] : []);
  for (const cut of group.timerCuts) {
    checkRowSchedules({ rows, schedules: cut.schedules }, 4, false);
    for (const schedule of cut.schedules) checkDelivery(schedule, cut.afterRows);
  }
}
