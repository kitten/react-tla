import { releasePins as pins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { observeJson, tlaHostValue as tla, traceAccepted, withScratch } from '../../../kit/host-replay.mjs';

const observe = fileURLToPath(new URL('./observe-hydration.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));
export const fixtures = ['match','attributes','root','text','boundary','selective','activity','document'];

export async function observeHydration({source, mode}, fixture, mutant = '') {
  return observeJson(observe, [source, mode, fixture, mutant], mode);
}

async function replay(module, model, observation, definitions, mutate = s => s) {
  return withScratch('rtla-hydration-', async scratch => {
    for (const file of [model, module + '.tla', module + '.trace.cfg']) {
      const source = readFileSync(new URL(file, import.meta.url),'utf8');
      writeFileSync(join(scratch,file.split('/').at(-1)), file === model ? mutate(source) : source);
    }
    writeFileSync(join(scratch, observation + '.tla'),
      '---- MODULE ' + observation + ' ----\n' +
      Object.entries(definitions).map(([key, value]) => key + ' == ' + tla(value)).join('\n') + '\n====\n');
    const name = module.split('/').at(-1);
    return traceAccepted(await checkModuleAsync(name + '.tla', name + '.trace.cfg', scratch), {
      rows: (definitions.Calls ?? definitions.Word).length, cursor: 'pos',
    });
  });
}

function regions(fixture, initial) {
  const byKind = kind => initial.find(n => n.kind === kind).id;
  if (fixture === 'selective') return {shell:byKind('footer'), first:byKind('button'),
    second:initial.filter(n => n.kind === 'button')[1].id};
  if (fixture === 'boundary') return {boundary:byKind('em')};
  if (fixture === 'activity') return {activity:byKind('strong')};
  return {shell:byKind(({match:'section',attributes:'p',root:'section',text:'section',document:'main'})[fixture])};
}

const retainedIn = (snap,id) => snap.frame.some(([actual]) => actual === id);

function witnesses(fixture, initial, settled) {
  const stack = [];
  const owner = new Map();
  for (const {id,kind,text,parent} of initial) {
    if (kind === '!' && ['/$','/&'].includes(text)) {
      const opening = stack.pop();
      assert.equal(opening?.parent,parent);
      assert.equal(text,opening.text === '&' ? '/&' : '/$');
    } else {
      owner.set(id,stack.at(-1)?.id ?? 'root');
      if (kind === '!' && ['$','$!','$?','$~','&'].includes(text)) stack.push({id,text,parent});
    }
  }
  assert.equal(stack.length,0);
  return Object.fromEntries(Object.entries(regions(fixture,initial)).map(([r,id]) =>
    [r,{target:owner.get(id), replaced:!retainedIn(settled,id)}]));
}

export const replayDOM = (fixture, {initial,calls,snapshots}, mutate) =>
  replay('TraceDOMHydration', './DOMHydration.tla', 'DOMHydrationObservation', {
    Tree:initial, Calls:calls, Witnesses:witnesses(fixture,initial,snapshots.at(-1)),
  }, mutate);

// Replay callbacks in observation order using the independently read settled frame.
export function publicWord(fixture, {initial,snapshots}) {
  const registration = regions(fixture,initial);
  const InitialFrame = Object.fromEntries(Object.keys(registration).map(r => [r,'server']));
  let current = InitialFrame;
  let delivered = [];
  const ready = new Set();
  const Word = [];
  let previous = [];
  const push = (op, region, frame = current) =>
    Word.push({ request:{op,region}, frame, ready:[...ready], delivered:[...delivered] });
  for (const snap of snapshots) {
    if (snap.label === 'blocked') {
      push('select','first');
      push('begin','first');
      push('pause','first');
    }
    if (snap.label === 'selected') push('select','second');
    const frame = Object.fromEntries(Object.entries(registration)
      .map(([r,id]) => [r,retainedIn(snap,id) ? 'server' : 'client']));
    assert.deepEqual(snap.events.slice(0,previous.length),previous);
    for (const {op,name:r} of snap.events.slice(previous.length)) {
      assert.ok(Object.hasOwn(registration,r));
      if (op === 'click') {
        delivered = [...delivered,r];
        push('deliver',r);
      } else {
        assert.equal(op,'layout');
        assert.ok(!ready.has(r));
        push('begin',r);
        push(frame[r] === 'server' ? 'reuse' : 'replace',r);
        current = {...current,[r]:frame[r]};
        ready.add(r);
        push('settle',r);
      }
    }
    previous = snap.events;
    assert.deepEqual(current,frame,'A region changed without becoming ready');
  }
  assert.equal(ready.size,Object.keys(registration).length);
  return { InitialFrame, Word };
}

export const replayPublic = (definitions, mutate) => {
  const dir = '../../l0/hydration/';
  // Public replay lives with its model. Copy the replay module by its relative path.
  return replay(dir + 'TraceHydration', dir + 'HydrationContract.tla', 'HydrationObservation', definitions, mutate);
};

// The public model permits many valid schedules and either settlement.
// These fixtures additionally promise concrete frames and click checkpoints.
function checkSnapshots(fixture, {initial,snapshots}) {
  const selective = fixture === 'selective';
  const labels = selective ? ['shell','blocked','selected','settled'] : ['settled'];
  assert.deepEqual(snapshots.map(s => s.label),labels,'Missing or reordered hydration checkpoint');
  const original = initial.map(({id,parent,kind,text}) => [id,parent,kind,text]);
  const recovery = ['root','text','boundary'].includes(fixture);
  for (const {label,events,errors,frame} of snapshots) {
    assert.equal(errors,Number(recovery),'Incorrect hydration recovery count');
    if (selective) {
      const callbacks = ['layout:shell','layout:second','click:second','layout:first','click:first'];
      const count = {shell:1,blocked:1,selected:3,settled:5}[label];
      assert.deepEqual(events.map(e => e.op + ':' + e.name),callbacks.slice(0,count),
        'Incorrect selective hydration callbacks');
    } else {
      const name = fixture === 'boundary' || fixture === 'activity' ? fixture : 'shell';
      assert.deepEqual(events,[{op:'layout',name}],'Incorrect settled hydration callbacks');
    }
    if (!recovery) {
      assert.deepEqual(frame,original,'Retained hydration frame changed');
      continue;
    }
    const [outer,inner,last] = frame.map(([id]) => id);
    const fresh = fixture === 'boundary' ? [outer,inner] : [outer,inner,last];
    const existing = new Set(['root', ...initial.map(n => n.id)]);
    assert.ok(new Set(fresh).size === fresh.length && fresh.every(id =>
      typeof id === 'string' && id.length && !existing.has(id)), 'Expected fresh recovery identities');
    const expected = fixture === 'boundary'
      ? [[outer,'root','b',''],[inner,outer,'#','client'],...original.slice(-2)]
      : [[outer,'root','section',''],...(fixture === 'text'
        ? [[inner,outer,'#','client'],[last,outer,'#',' tail']]
        : [[inner,outer,'b',''],[last,inner,'#','client']])];
    assert.deepEqual(frame,expected,'Incorrect hydration recovery frame');
  }
}

export async function verifyHydration(source, fixture, observation) {
  const {calls,snapshots} = observation;
  if (source === 'main') {
    assert.ok(calls.some(a => a.op === 'getFirstHydratableChildWithinContainer'));
    const checkpoints = [];
    let previous = 0;
    for (const {label,events} of snapshots) {
      checkpoints.push(...events.slice(previous).map(({op,name}) => [op,name]), ['snapshot',label]);
      previous = events.length;
    }
    assert.deepEqual(calls.filter(a => ['layout','click','snapshot'].includes(a.op))
      .map(a => [a.op,a.arg]), checkpoints, 'Host and public observations disagree on callback order');
    assert.ok(await replayDOM(fixture,observation), 'DOM host word, completion evidence or retained identities rejected');
  } else assert.equal(calls.length,0);
  assert.ok(await replayPublic(publicWord(fixture,observation)), 'Settled public observation rejected');
  checkSnapshots(fixture,observation);
}

export async function gradeHydration(variant, selected = fixtures, mutant = '') {
  const {source,mode,hostMode} = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(selected.map(async fixture => {
    const row = {id:['hydration',fixture,source,mode,hostMode].join('/'),
      sourceTag:'OBSERVED', level:'MUST', ...variant, jsdom:pins.jsdom,
      ...(source === 'main' ? {reactDOMSource:pin} : {release,scope:'Public identities, layout, errors and events. No private host-call probe.'})};
    try {
      const observation = await observeHydration(variant,fixture,mutant);
      const {calls,snapshots} = observation;
      await verifyHydration(source,fixture,observation);
      return {...row,status:'PASS',observed:{snapshots,
        ...(source === 'main' ? {calls} : {})}};
    } catch (error) {
      return {...row,status:'FAIL',finding:error.stderr?.trim() || error.message};
    }
  }));
}
