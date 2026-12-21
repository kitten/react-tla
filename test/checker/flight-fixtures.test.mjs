import { expect, test } from 'vitest';
import {
  checkClientCapture, checkDeferredSchedules, checkRowSchedules, checkServerCapture, checkWireCapture, checkWireReceipts,
} from '../../src/flight/shared/replay-fixtures.mjs';

function wireCapture() {
  const step = (kind, slot) => ({ kind, slot, closed: kind === 'end', branches: [{}, {}], label: '' });
  const row = slot => [...Array.from({ length: 3 }, () => step('fragment', slot)), step('feed', slot)];
  const root = () => [...row(0), step('demand', 1), step('demand', 2)];
  const read = step('root', 0);
  const end = step('end', 0);
  const capture = {
    target: 'release', mode: 'production', authored: ['$🍐', 'left', '$right'],
    observations: [
      { name: 'live-root-left-right', steps: [read, ...root(), ...row(1), ...row(2), end] },
      { name: 'root-right-left', steps: [read, ...root(), ...row(2), ...row(1), end] },
      { name: 'right-root-left', steps: [read, ...row(2), ...root(), ...row(1), end] },
    ],
  };
  for (const { steps } of capture.observations) {
    const root = steps.findIndex(s => s.kind === 'feed' && s.slot === 0);
    for (const s of steps.slice(root)) s.label = '$🍐';
  }
  return capture;
}

test('wire receipts connect producer slots, rendered cuts and pinned close to their data rows', () => {
  const { authored } = wireCapture();
  const rows = ['{"label":"$$🍐","branches":["$@1","$@2"]}', '"left"', '"$$right"']
    .map((body, id) => ({ id, body, line: id + ':' + body + '\n' }));
  const steps = [
    { kind: 'feed', slot: 0, html: '<main><h1>$🍐</h1><i>pending-1</i><i>pending-2</i></main>' },
    { kind: 'feed', slot: 1, html: '<main><h1>$🍐</h1><span>left</span><i>pending-2</i></main>' },
    { kind: 'feed', slot: 2, html: '<main><h1>$🍐</h1><span>left</span><span>$right</span></main>' },
  ];
  const probes = [...rows.map(({ id, body }) => ['row', id, 0, body]), ['close']];
  const capture = {
    authored, rows, ids: [0, 1, 2], settleOrder: [1, 2],
    serverProbes: [...rows.map(({ id }) => ['new', id]), ...rows.map(({ id, body }) => ['model', id, body])],
    observations: [{ steps, probes, finalHTML: steps.at(-1).html, commitHistory: '1,2' }],
  };
  const check = copy => checkWireReceipts(copy, 'pin', 'forward');
  check(capture);
  for (const change of [
    c => c.settleOrder.reverse(), c => c.ids.reverse(), c => c.serverProbes.pop(),
    c => { c.rows[1].line = c.rows[2].line; },
    c => c.serverProbes.unshift(...c.serverProbes.splice(3)),
    c => c.observations[0].probes.unshift(c.observations[0].probes.pop()),
    c => c.observations[0].probes.pop(), c => c.observations[0].probes.shift(),
    c => { c.observations[0].steps[0].html = steps.at(-1).html; },
    c => { c.observations[0].finalHTML = ''; },
    c => { c.observations[0].commitHistory = '2,1'; },
  ]) {
    const copy = structuredClone(capture);
    change(copy);
    expect(() => check(copy)).toThrow();
  }
});

test('wire stages reflect delivery even when a retained child initializes early', () => {
  const capture = wireCapture();
  capture.target = 'pin';
  capture.mode = 'development';
  for (const row of capture.observations) {
    let stages = ['pending', 'absent', 'absent'];
    row.steps = row.steps.map(s => {
      if (s.kind === 'feed') {
        stages[s.slot] = 'fulfilled';
        if (s.slot === 0) stages = stages.map(stage => stage === 'absent' ? 'pending' : stage);
      }
      return { ...s, stages: [...stages] };
    });
  }
  const check = () => checkWireCapture(capture, 'pin', 'development', 'forward');
  for (const step of capture.observations[2].steps.slice(1, 4)) step.stages[2] = 'pending';
  check();
  const { steps } = capture.observations[2];
  steps[2].stages[2] = 'absent';
  expect(check).toThrow();
  steps[2].stages[2] = 'pending';
  steps[5].stages[2] = 'resolved_model';
  expect(check).toThrow();
  steps[4].stages[2] = 'resolved_model';
  check();
  steps[7].stages[2] = 'resolved_model';
  expect(check).toThrow();
  steps[7].stages[2] = 'fulfilled';
  steps[4].stages[2] = 'absent';
  expect(check).toThrow();
});

test('wire replay requires both buffered schedules and all three fragments for each row', () => {
  const check = capture => checkWireCapture(capture, 'release', 'production', 'forward');
  check(wireCapture());
  expect(() => checkWireCapture(wireCapture(), 'release', 'production', 'reverse')).toThrow();
  for (const change of [
    rows => rows.splice(1),
    rows => { rows[2].steps = rows[1].steps; },
    rows => rows[1].steps.splice(2, 1),
    rows => { rows[2].steps[1].slot = 1; },
    rows => { rows[0].steps[0].closed = 0; },
    rows => { rows[1].steps.at(-1).label = '$pear'; },
  ]) {
    const capture = wireCapture();
    change(capture.observations);
    expect(() => check(capture)).toThrow();
  }
});

function serverCapture() {
  const root = [['value', 0, 'root'], ['emit', 0, 'root']];
  const reserve = [['reserve', 1], ['reserve', 2]];
  const retried = [['suspend'], ['ping'], ['attempt']];
  const scenario = (name, operations) => {
    const work = [['attempt'], ...operations, ['end']].map(([kind, slot = 0, value = '']) => ({ kind, slot, value }));
    const word = work.filter(e => !['suspend', 'ping', 'attempt'].includes(e.kind));
    return { name, target: 'pin', mode: 'development', word, work };
  };
  return [
    scenario('plain-late-pipe', root),
    scenario('retry-same-slot', [...retried, ...retried, ...root]),
    scenario('out-of-order-settle', [...reserve, ...root, ['error', 2, 'err'], ['emit', 2, 'err'],
      ['ping', 1], ['attempt', 1], ['value', 1, 'done'], ['emit', 1, 'done']]),
    scenario('abort-pending', [...reserve, ...root, ['abort'], ['emit', 1], ['emit', 2]]),
  ];
}

test('server replay binds each public word and retry schedule to the named fixture', () => {
  const check = capture => checkServerCapture(capture, 'pin', 'development');
  check(serverCapture());
  for (const change of [
    rows => { rows[1].work = rows[0].work; },
    rows => rows[1].work.splice(1, 3),
    rows => { rows[2].work = rows[3].work; },
    rows => { rows[2].word = rows[3].word; },
    rows => { rows[3].word[6].slot = 1; },
    rows => { rows[0].mode = 'production'; },
  ]) {
    const capture = serverCapture();
    change(capture);
    expect(() => check(capture)).toThrow();
  }
});

function clientCapture() {
  const root = { kind: 'reference', slot: 0, value: '', ref: 1 };
  const fruit = { kind: 'escaped', slot: 0, value: '$🍐', ref: 0 };
  const item = { kind: 'model', slot: 1, value: 'child', ref: 0 };
  const error = { kind: 'error', slot: 1, value: 'fixture-error', ref: 0 };
  const waiting = () => ({ kind: 'waiting', value: '', ref: 0 });
  const observe = (kind, row, slot = 0) => ({ kind, slot, row, results: [waiting(), waiting()] });
  const split = row => ['prefix', 'continue', 'continue', 'last'].map(kind =>
    observe(kind, kind === 'continue' ? undefined : row));
  const read = observe('read');
  const demand = observe('read', undefined, 1);
  const end = observe('end');
  const text = row => observe('string', row);
  return [
    ['binary-eager-escape', [read, ...split(fruit), end]],
    ['string-lazy-escape', [text(fruit), end, read]],
    ['binary-eager-child', [read, ...split(root), demand, ...split(item), end]],
    ['string-lazy-child', [text(root), text(item), end, read, demand]],
    ['string-rejected-child', [read, text(root), demand, text(error), end]],
    ['binary-missing-pending-child', [read, ...split(root), demand, end]],
    ['string-missing-late-child', [text(root), end, read, demand]],
  ].map(([name, word]) => ({ name, word, target: 'release', mode: 'production' }));
}

test('client replay requires each named read program before erasing binary prefixes', () => {
  const check = fixtures => checkClientCapture(fixtures, 'release', 'production');
  check(clientCapture());
  for (const change of [
    rows => { rows[0].word[1].results[0] = { kind: 'fulfilled', value: '$🍐', ref: 0 }; },
    rows => { rows[2].word[3].results[0] = { kind: 'fulfilled', value: '', ref: 1 }; },
    rows => { rows[0].word[4].results[0].value = 'ESCAPED'; },
    rows => { rows[0].word[4].results[0].ref = '0'; },
    rows => rows[6].word.pop(),
    rows => { rows[4].word = rows[3].word; },
    rows => rows[2].word.splice(2, 1),
    rows => { rows[4].word[3].row.value = 'child'; },
    rows => rows[0].word[0].results.push({}),
  ]) {
    const fixtures = clientCapture();
    change(fixtures);
    expect(() => check(fixtures)).toThrow();
  }
});

test('cyclic schedules cover every row permutation and demand exactly once', () => {
  const rows = [':N1\n', '1:[]\n', '0:{}\n'];
  const schedules = [['0', '1'], ['1', '0']].flatMap(order =>
    [0, 1, 2, 3].map(demand => ({ order, demand })));
  expect([...checkRowSchedules({ rows, schedules }, 2).keys()]).toEqual(['1', '0']);
  for (const replacement of [schedules[1], { order: ['0', '0'], demand: 0 },
    { order: ['0', '2'], demand: 0 }, { order: ['0', '1'], demand: 4 }]) {
    expect(() => checkRowSchedules({ rows, schedules: [replacement, ...schedules.slice(1)] }, 2)).toThrow();
  }
});

test('deferred capture binds the alias and observation cuts to each row order', () => {
  const rows = ['0:{"anchor":"$@1","reader":"$@2"}\n', '3:[["entry",{"label":"value","alias":"$1:map"}]]\n',
    '1:{"map":"$Q3"}\n', '2:"$1:map"\n'];
  const wireBase64 = Buffer.from(rows.join('')).toString('base64');
  const orders = ['0123', '0132', '0213', '0231', '0312', '0321', '1023', '1032', '1203', '1230', '1302', '1320',
    '2013', '2031', '2103', '2130', '2301', '2310', '3012', '3021', '3102', '3120', '3201', '3210'];
  const aliases = ['0123', '0132', '0213', '1023', '1032', '1203', '2013', '2103'];
  const schedules = orders.map(key => ({ order: [...key], anchorAt: key.endsWith('2') ? 3 : 4,
    readerAt: 4, entryAlias: aliases.includes(key) }));
  const timerCuts = [0, 1, 2, 3].map(afterRows => ({afterRows, schedules: structuredClone(schedules)}));
  const group = { rows, schedules, timerCuts, wireBase64, anchor: '1', reader: '2', writer: '3', originalAlias: false };
  checkDeferredSchedules(group, true);
  const timed = structuredClone(group);
  timed.rows.splice(2, 0, '1:D{"time":1}\n');
  timed.rows.splice(4, 0, '2:D{"time":2}\n');
  timed.wireBase64 = Buffer.from(timed.rows.join('')).toString('base64');
  for (const {afterRows, schedules} of timed.timerCuts) {
    const restored = [['1230', '1302', '1320', '2130'], ['1230', '2130'], [], []][afterRows];
    for (const item of schedules) if (restored.includes(item.order.join(''))) item.entryAlias = true;
  }
  checkDeferredSchedules(timed, true, true);
  expect(() => checkDeferredSchedules(timed, true, false)).toThrow();
  for (const change of [
    rows => rows.push(...rows.splice(2, 1)),
    rows => { rows[2] = '1:D{"notTiming":1}\n'; },
    rows => { rows[2] = '1:D{"time":1e999}\n'; },
    rows => { rows[2] = '1:D{"time":1,"extra":true}\n'; },
    rows => rows.push(':N1\n'),
  ]) {
    const altered = structuredClone(timed);
    change(altered.rows);
    altered.wireBase64 = Buffer.from(altered.rows.join('')).toString('base64');
    expect(() => checkDeferredSchedules(altered, true, true)).toThrow();
  }
  for (const change of [
    cuts => cuts.pop(),
    cuts => cuts[2].schedules.pop(),
    cuts => { cuts[1].schedules.find(s => s.order.join('') === '2130').entryAlias = false; },
    cuts => { cuts[2].schedules.find(s => s.order.join('') === '2130').entryAlias = true; },
  ]) {
    const altered = structuredClone(timed);
    change(altered.timerCuts);
    expect(() => checkDeferredSchedules(altered, true, true)).toThrow();
  }
  expect(() => checkDeferredSchedules({ ...group, writer: '1', anchor: '3' }, true)).toThrow();
  for (const change of [
    items => { items[0] = items[1]; },
    items => { items[0].entryAlias = false; items[3].entryAlias = true; },
    items => { items[0].anchorAt = 3; },
    items => { items[0].readerAt = 3; },
  ]) {
    const altered = structuredClone(group);
    change(altered.schedules);
    expect(() => checkDeferredSchedules(altered, true)).toThrow();
  }
});
