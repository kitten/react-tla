import {expect, test} from 'vitest';
import {
  captureReleaseTrace, captureReleaseTraceAsync, checkCaptureEvents, checkModule,
  replayLibraryTrace, replayStoreTrace, replaySuspenseOutcomes, replayWordTrace,
  tagWord, traceCodecVersion, traceValues,
} from '../src/api.mjs';

const requiredEvents = ['input', 'checkpoint', 'terminal', 'unmount', 'listeners'];
const project = value => Object.is(value, -0) ? 'negative' : 'positive';

async function record(source, mode, fault) {
  const active = new Set();
  let value = -0;
  const subscribe = fn => {
    active.add(fn);
    return () => {
      if (fault !== 'leak') active.delete(fn);
      if (fault === 'throw') throw Error('subscription cleanup');
    };
  };
  return captureReleaseTraceAsync({
    source, mode, maxRounds: 8, listenerCount: () => active.size,
    captureEvents: [...requiredEvents, 'frame', 'drained'],
    component(R) {
      return project(R.useSyncExternalStore(subscribe, () => value));
    },
    async steps(s) {
      s.drain();
      s.input('write', () => {
        Promise.resolve().then(() => {
          value = 0;
          for (const fn of active) fn();
        });
      });
      await s.checkpoint('after write', 2);
    },
  });
}

for (const source of ['main', 'release']) for (const mode of ['development', 'production']) {
  test(source + ' ' + mode + ' reader bookkeeping cannot satisfy a component effect requirement', () => {
    const capture = withEffect => captureReleaseTrace({
      source, mode, captureEvents: ['setup', 'cleanup', 'frame'],
      component(R) {
        if (withEffect) R.useInsertionEffect(() => () => {}, []);
        return String(R.useSyncExternalStore(() => () => {}, () => 7));
      },
    });
    const reader = capture(false);
    for (const kind of ['setup', 'cleanup']) {
      expect(checkCaptureEvents(reader, [kind])).toEqual({pass:false, reason:'Missing required capture event: ' + kind});
    }
    const subject = capture(true);
    expect(checkCaptureEvents(subject, ['frame', 'setup', 'cleanup'])).toEqual({pass:true});
    expect(subject.events.filter(e => e.label === 'useInsertionEffect').map(e => e.kind)).toEqual(['setup', 'cleanup']);
    for (const change of [{index:1000}, {text:'different'}]) {
      const copy = structuredClone(reader);
      Object.assign(copy.events[0], change);
      expect(checkCaptureEvents(copy, ['frame'])).toEqual({pass:false, reason:'Invalid row for frame'});
    }
  });

  test(source + ' ' + mode + ' captures bounded checkpoints and actual teardown', async () => {
    const capture = await record(source, mode);
    expect(checkCaptureEvents(capture, requiredEvents)).toEqual({pass:true});
    expect(capture.events).toMatchObject([
      {kind:'frame', input:0}, {kind:'drained', input:0},
      {kind:'input', input:1, label:'write'}, {kind:'frame', input:1},
      {kind:'checkpoint', input:1, label:'after write', turns:2, text:'positive'},
      {kind:'drained', input:1}, {kind:'unmount', children:0},
      {kind:'listeners', count:0}, {kind:'terminal', errors:[]},
    ]);
    expect(Object.isFrozen(capture.events.at(-1).errors)).toBe(true);
    expect(traceValues(capture, ['snapshot']).map(r => r.snapshot))
      .toEqual(['number:-0', 'number:-0', 'number:0', 'number:0']);
    const leak = await record(source, mode, 'leak');
    expect(checkCaptureEvents(leak, ['listeners'])).toMatchObject({pass:false, reason:expect.stringContaining('listeners')});
    expect(checkCaptureEvents(leak, ['terminal'])).toEqual({pass:true});
    const broken = await record(source, mode, 'throw');
    expect(broken.events.at(-1).errors).toMatchObject([
      {kind:'uncaught', phase:'teardown', message:expect.stringContaining('subscription cleanup')},
    ]);
    expect(checkCaptureEvents(broken, ['terminal'])).toMatchObject({pass:false, reason:expect.stringContaining('terminal')});
    if (source === 'release') {
      const result = replayStoreTrace({...capture, project, requiredEvents});
      expect(result.accepted, result.reason).toBe(true);
      expect(result.rejectedTampered).toBe(true);
      expect(result.traceOrigin).toBe('captured in this process');
      expect(replayStoreTrace({...leak, project, requiredEvents})).toMatchObject({accepted:false, runs:null});
      expect(replayStoreTrace({...broken, project, requiredEvents})).toMatchObject({accepted:false, runs:null});
    }
  });
}

test('a requirement names the missing event and cannot use a summary from a different capture', async () => {
  const options = {component: R => String(R.useSyncExternalStore(() => () => {}, () => 1))};
  const plain = captureReleaseTrace(options);
  expect(plain).not.toHaveProperty('events');
  expect(checkCaptureEvents(plain, [])).toEqual({pass:true});
  for (const event of requiredEvents) {
    const reason = 'Missing required capture event: ' + event;
    expect(checkCaptureEvents(plain, [event])).toEqual({pass:false, reason});
    expect(replayStoreTrace({...plain, requiredEvents:[event], project() { throw Error('projection ran'); }}))
      .toMatchObject({accepted:false, reason});
    expect(replayLibraryTrace({...plain, model:'Test', config:'unused', checkModule, requiredEvents:[event]}))
      .toMatchObject({accepted:false, reason});
  }
  const another = captureReleaseTrace({...options, captureEvents:['unmount']});
  expect(checkCaptureEvents({...plain, events:another.events}, ['unmount']).pass).toBe(false);
  expect(() => captureReleaseTrace({...options, captureEvents:['listeners']})).toThrow('listenerCount');
  await expect(captureReleaseTraceAsync({...options, maxRounds:2, steps:s => s.checkpoint('late', 3)}))
    .rejects.toThrow('maxRounds');
});

test('v1 labels payload identity before cloning and preserves missing, falsy and marker values', () => {
  const shared = {};
  const capture = captureReleaseTrace({
    component: () => 'shown',
    read: () => ({
      negative: -0, zero: 0, decimal: 1.5, nan: NaN, infinite: Infinity, nil: null, absent: undefined,
      empty: '', no: false, marker: 'throws', string: 'number:-0', shared, distinct: {},
    }),
  });
  expect(capture.codec.version).toBe(1);
  expect(capture.codec.version).toBe(traceCodecVersion);
  expect(Object.isFrozen(capture.codec.rows[0])).toBe(true);
  const copy = JSON.parse(JSON.stringify(capture));
  const selected = [...Object.keys(capture.rows[0]).filter(k => k !== 'kind'), 'missing'];
  const [frame, drain] = traceValues(copy, selected);
  expect(frame).toMatchObject({
    negative:'number:-0', zero:'number:0', decimal:'number:1.5', nan:'number:NaN', infinite:'number:Infinity',
    nil:'null:', absent:'undefined:', missing:'missing:', empty:'string:', no:'boolean:false',
    marker:'string:throws', string:'string:number:-0', shared:'ref:0',
  });
  expect(frame.shared).toEqual(drain.shared);
  expect(frame.distinct).not.toEqual(drain.distinct);
  copy.codec.rows[0].nan = 'number:1.5';
  expect(() => traceValues(copy, ['nan'])).toThrow('rows[0].nan');
  expect(() => traceValues({...copy, codec:{version:2}}, ['nan'])).toThrow('version 2');
  expect(() => captureReleaseTrace({component:() => 'shown', read:() => ({data:Symbol()})})).toThrow('rows[0].data');
});

function wordOptions(capture, mutation, expected) {
  const renderModule = word => `---- MODULE TraceValues ----
EXTENDS Naturals, Sequences
Word == ${word}
VARIABLE i
Init == i = 0
Next == i < Len(Word) /\\ i' = i+1
Correct == IF i = 0 THEN TRUE ELSE Word[i].value = "${expected}"
NeverAccepted == i # Len(Word) \\/ ~Correct
====`;
  const config = 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ';
  return {
    ...capture, model:'TraceValues', cursor:'i', cursorStart:0, checkModule, renderModule, valueFields:['value'],
    safetyConfig:config+'Correct', acceptConfig:config+'NeverAccepted', properties:['Correct'],
    faults:{Correct:(_, tampered) => renderModule(tampered)},
    tamperedRows:capture.rows.with(-1, {...capture.rows.at(-1), value:mutation}),
  };
}

test('the actual checker distinguishes colliding words and rejects only ambiguous legacy fields', () => {
  for (const [value, mutation] of [[-0, 0], [NaN, 1.5], [{}, {}]]) {
    const capture = captureReleaseTrace({component: () => null, read: () => ({value, label:'ok'})});
    const options = wordOptions(capture, mutation, tagWord()(value));
    const replay = replayWordTrace(options);
    expect(replay.accepted, replay.reason).toBe(true);
    expect(replay.rejectedTampered).toBe(true);
    const legacy = {rows:structuredClone(capture.rows), reactVersion:capture.reactVersion};
    expect(replayWordTrace({...options, ...legacy, codec:undefined})).toMatchObject({
      accepted:false, reason:expect.stringMatching(/rows\[0\]\.value: ambiguous legacy/), runs:null,
    });
    expect(traceValues(legacy, ['label'])[0].label).toBe('string:ok');
  }
  const legacy = captureReleaseTrace({component:() => null, read:() => ({value:2})});
  const {rows, reactVersion} = structuredClone(legacy);
  expect(replayWordTrace(wordOptions({rows, reactVersion}, 3, 'number:2')).accepted).toBe(true);
});

const escapedStrings = [['\b','b'], ['\0','u0000'], ['\ud800','ud800'], ['\f','f']];

test('selected control strings survive the solver literal parser and old v1 sidecars', () => {
  for (const [value, collision] of escapedStrings) {
    const capture = captureReleaseTrace({component: () => 'shown', read: () => ({value})});
    const copy = JSON.parse(JSON.stringify(capture));
    for (const row of copy.codec.rows) row.value = 'string:' + value;
    for (const word of [capture, copy]) {
      const result = replayWordTrace(wordOptions(word, collision, tagWord()(value)));
      expect(result.accepted, result.reason).toBe(true);
      expect(result.rejectedTampered).toBe(true);
    }
  }
});

test('store projection compares committed strings without JSON escape collisions', () => {
  const capture = captureReleaseTrace({
    component:R => R.useSyncExternalStore(() => () => {}, () => '\b'),
  });
  expect(replayStoreTrace(capture)).toMatchObject({accepted:true, rejectedTampered:true});
  expect(replayStoreTrace({...capture, project:()=> 'b'}).accepted).toBe(false);
  const {rows, reactVersion} = structuredClone(capture);
  for (const valueFields of [[], ['snapshot']]) {
    expect(replayStoreTrace({rows, reactVersion, valueFields}).accepted).toBe(true);
    expect(replayStoreTrace({rows, reactVersion, valueFields, project:()=> 'b'}).accepted).toBe(false);
  }
  const literal = rows.map(row => ({...row, text:'none'}));
  expect(replayStoreTrace({rows:literal, reactVersion, project:()=> 'none'}).accepted).toBe(true);
});

test('each store field selects the reader alphabet and retains extra selected fields', () => {
  for (const text of [0, null, {}, 'none']) {
    expect(() => traceValues({rows:[{kind:'drained', text}]}, ['text'])).toThrow('ambiguous legacy');
    expect(() => traceValues({rows:[{kind:'drained', text, snapshots:[]}]}, ['text'])).toThrow('ambiguous legacy');
  }
  const legacy = value => {
    const {rows, reactVersion} = structuredClone(captureReleaseTrace({
      component:R => R.useSyncExternalStore(() => () => {}, () => value),
      read:() => ({extra:0}),
    }));
    return {rows, reactVersion};
  };
  const plain = legacy('same'), marker = legacy('none');
  for (const field of ['snapshot', 'snapshots', 'gap', 'gapTrace']) {
    const valueFields = [field];
    expect(replayStoreTrace({...plain, valueFields}).accepted).toBe(true);
    expect(replayStoreTrace({...marker, valueFields}).reason).toContain('ambiguous legacy marker');
    expect(replayStoreTrace({...plain, valueFields:[field,'extra']}).reason).toContain('extra: ambiguous legacy');
  }
});

test('two distinct legacy snapshot strings keep separate projection entries', () => {
  let value = '\b', notify;
  const {rows, reactVersion} = structuredClone(captureReleaseTrace({
    component:R => R.useSyncExternalStore(fn => { notify = fn; return () => {}; }, () => value),
    steps(s) { s.drain(); value = 'b'; notify(); },
  }));
  const seen = [];
  const checked = replayStoreTrace({rows, reactVersion, project(x) { seen.push(x); return x; }});
  expect(seen).toEqual(['\b', 'b']);
  expect(checked).toMatchObject({accepted:true, rejectedTampered:true});
});

test('settled outcome replay distinguishes signed zeros, non-integers and escaped strings', async () => {
  for (const [expected, payload] of [[-0,0], [NaN,1.5], ...escapedStrings]) {
    const row = {outcome:'fulfilled', view:'content', boundary:false, expected};
    expect((await replaySuspenseOutcomes([{...row, payload:expected}])).pass).toBe(true);
    expect((await replaySuspenseOutcomes([{...row, payload}])).pass).toBe(false);
  }
});

test('JSON copies restore primitive snapshot identities for the store projection and StrictMode window', () => {
  let snapshot = -0;
  const label = value => Object.is(value, -0) ? 'minus' : Number.isNaN(value) ? 'nan' : 'wrong';
  const capture = captureReleaseTrace({
    strict:true, mode:'development',
    component:R => label(R.useSyncExternalStore(() => () => {}, () => snapshot)),
    onReplayGap() { snapshot = NaN; },
  });
  const copy = JSON.parse(JSON.stringify(capture));
  expect(copy.rows[0].snapshot).toBe(0);
  expect(copy.rows.at(-1).snapshot).toBe(null);
  const seen = [];
  const result = replayStoreTrace({...copy, project(value) { seen.push(value); return label(value); }});
  expect(seen).toEqual([-0, NaN]);
  expect(result.accepted, result.reason).toBe(true);
  expect(result.rejectedTampered).toBe(true);
  expect(result.traceOrigin).toBe('supplied by caller');
});

test.each(['throws', 'none', 'unset'])('only selected legacy payloads reject ambiguous marker %s', value => {
  const capture = captureReleaseTrace({component: () => null, read: () => ({value, status:'ok'})});
  const {rows, reactVersion} = structuredClone(capture);
  expect(traceValues(capture, ['value'])[0].value).toBe('string:' + value);
  expect(traceValues({rows}, ['status'])[0].status).toBe('string:ok');
  expect(replayWordTrace(wordOptions({rows, reactVersion}, 'fault', 'string:' + value))).toMatchObject({
    accepted:false, reason:expect.stringContaining('ambiguous legacy marker "' + value + '"'),
  });
});

test('a paired negative codec preserves mutations erased by JSON', () => {
  for (const [value, mutation] of [[-0, 0], [NaN, null], [null, Infinity]]) {
    const capture = captureReleaseTrace({component: () => 'ok', read: () => ({value})});
    const tag = tagWord();
    const options = wordOptions(capture, mutation, tag(value));
    const tamperedCodec = structuredClone(capture.codec);
    tamperedCodec.rows.at(-1).value = tag(mutation);
    const copy = JSON.parse(JSON.stringify({...capture, tamperedRows:options.tamperedRows, tamperedCodec}));
    expect(copy.tamperedRows).toEqual(copy.rows);
    const checked = replayWordTrace({...options, ...copy});
    expect(checked.accepted, checked.reason).toBe(true);
    expect(checked.rejectedTampered).toBe(true);
    copy.tamperedCodec.rows.at(-1).value = 'number:2';
    expect(replayWordTrace({...options, ...copy})).toMatchObject({
      accepted:false, reason:expect.stringContaining('rows[1].value'),
    });
  }
});

test('copying reader arrays through JSON cannot manufacture a changed snapshot', () => {
  const capture = captureReleaseTrace({
    component:R => String(R.useSyncExternalStore(() => () => {}, () => -0)),
    read:() => ({value:'unrelated'}),
  });
  const options = wordOptions(capture, 'irrelevant', 'number:-0');
  const renderModule = word => options.renderModule(word).replace('Word[i].value', 'Word[i].snapshots[1]');
  const pair = JSON.parse(JSON.stringify({...capture, tamperedRows:options.tamperedRows}));
  const result = replayWordTrace({...options, ...pair, renderModule, valueFields:['snapshots'],
    faults:{Correct:(_, negative) => renderModule(negative)}});
  expect(result).toMatchObject({accepted:false, rejectedTampered:false});
  expect(result.runs.pristine.status).toBe(0);
});

test('unselected nested payloads preserve structural records or use the enclosing identity', () => {
  const circular = {};
  circular.self = circular;
  for (const details of [{unknown:null}, {items:[undefined, NaN]}, {optional:undefined}, {}, circular]) {
    const capture = captureReleaseTrace({
      component: R => String(R.useSyncExternalStore(() => () => {}, () => 7)),
      read: () => ({details, value:7, ordinary:{items:[1, 2]}}),
    });
    for (const word of details === circular ? [capture] : [capture, JSON.parse(JSON.stringify(capture))]) {
      const options = wordOptions(word, 8, 'number:7');
      const checked = replayWordTrace({...options, renderModule(text) {
        expect(text).toContain('ordinary |-> [items |-> <<1, 2>>]');
        expect(text).toContain('details |-> "ref:0"');
        return options.renderModule(text);
      }});
      expect(checked.accepted, checked.reason).toBe(true);
      expect(checked.rejectedTampered).toBe(true);
      expect(replayStoreTrace(word)).toMatchObject({accepted:true, rejectedTampered:true});
    }
  }
});

test('unselected store and custom slots survive a partial word projection after JSON', () => {
  const capture = captureReleaseTrace({
    component: R => String(R.useSyncExternalStore(() => () => {}, () => NaN)),
    read: () => ({value: NaN, revision: 7, extra: undefined}),
  });
  for (const word of [capture, JSON.parse(JSON.stringify(capture))]) {
    const result = replayWordTrace(wordOptions(word, 1.5, 'number:NaN'));
    expect(result.accepted, result.reason).toBe(true);
    expect(result.rejectedTampered).toBe(true);
    const store = replayStoreTrace(word);
    expect(store.accepted, store.reason).toBe(true);
    expect(store.rejectedTampered).toBe(true);
  }
  const {rows, reactVersion} = JSON.parse(JSON.stringify(capture));
  const legacy = {rows: rows.map(row => ({...row, value: row.revision})), reactVersion};
  const result = replayWordTrace(wordOptions(legacy, 8, 'number:7'));
  expect(result.accepted, result.reason).toBe(true);
  expect(result.rejectedTampered).toBe(true);
});
