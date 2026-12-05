import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { tla } from './conformance.mjs';

const exec = promisify(execFile);
const observe = fileURLToPath(new URL('./observe-hydration.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const pins = createRequire(import.meta.url)('../../../harness/package.json').dependencies;
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));
export const fixtures = ['match','attributes','root','text','boundary','selective','activity','document'];

export async function observeHydration({source, mode}, fixture, mutant = '') {
  const { stdout } = await exec(process.execPath, [observe, source, mode, fixture, mutant],
    { env: { ...process.env, NODE_ENV:mode }, timeout:15000 });
  return JSON.parse(stdout);
}

async function replay(module, model, observation, definitions, mutate = s => s) {
  const scratch = mkdtempSync(join(tmpdir(),'rtla-hydration-'));
  try {
    for (const file of [model, module + '.tla', module + '.trace.cfg']) {
      const source = readFileSync(new URL(file, import.meta.url),'utf8');
      writeFileSync(join(scratch,file.split('/').at(-1)), file === model ? mutate(source) : source);
    }
    writeFileSync(join(scratch, observation + '.tla'),
      '---- MODULE ' + observation + ' ----\n' +
      Object.entries(definitions).map(([key, value]) => key + ' == ' + tla(value)).join('\n') + '\n====\n');
    const name = module.split('/').at(-1);
    const { status, output } = await checkModuleAsync(name + '.tla', name + '.trace.cfg', scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output);
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}

export const replayDOM = ({initial,calls}, mutate) =>
  replay('TraceDOMHydration', './DOMHydration.tla', 'DOMHydrationObservation', { Tree:initial, Calls:calls }, mutate);

// Layout observations supply readiness. Identity in each independently read frame supplies reuse/replacement.
export function publicWord(fixture, {initial,snapshots}) {
  const byKind = kind => initial.find(n => n.kind === kind).id;
  const isSelective = fixture === 'selective';
  const registration = isSelective ? {shell:byKind('footer'), first:byKind('button'),
    second:initial.filter(n => n.kind === 'button')[1].id}
    : fixture === 'boundary' ? {boundary:byKind('em')}
    : fixture === 'activity' ? {activity:byKind('strong')}
    : {shell:byKind(({match:'section',attributes:'p',root:'section',text:'section',document:'main'})[fixture])};
  const InitialFrame = Object.fromEntries(Object.keys(registration).map(r => [r,'server']));
  let current = InitialFrame;
  let delivered = [];
  const ready = new Set();
  const Word = [];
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
      .map(([r,id]) => [r,snap.frame.some(([actual]) => actual === id) ? 'server' : 'client']));
    for (const r of snap.layouts.filter(r => !ready.has(r))) {
      assert.ok(Object.hasOwn(registration,r));
      push('begin',r);
      push(frame[r] === 'server' ? 'reuse' : 'replace',r);
      current = {...current,[r]:frame[r]};
      ready.add(r);
      push('settle',r);
    }
    assert.deepEqual(current,frame,'A region changed without becoming ready');
    for (const r of snap.clicks.slice(delivered.length)) {
      delivered = [...delivered,r];
      push('deliver',r);
    }
    assert.deepEqual(delivered,snap.clicks);
  }
  assert.equal(ready.size,Object.keys(registration).length);
  return { InitialFrame, Word };
}

export const replayPublic = (definitions, mutate) => {
  const dir = '../../l0/hydration/';
  // Public replay lives with its model. Copy the replay module by its relative path.
  return replay(dir + 'TraceHydration', dir + 'HydrationContract.tla', 'HydrationObservation', definitions, mutate);
};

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
      assert.ok(await replayPublic(publicWord(fixture,observation)), 'Settled public observation rejected');
      if (source === 'main') {
        assert.ok(calls.some(a => a.op === 'getFirstHydratableChildWithinContainer'));
        assert.ok(await replayDOM(observation), 'DOM host word or retained identities rejected');
      } else assert.equal(calls.length,0);
      return {...row,status:'PASS',observed:{snapshots,
        ...(source === 'main' ? {calls} : {})}};
    } catch (error) {
      return {...row,status:'FAIL',finding:error.stderr?.trim() || error.message};
    }
  }));
}
