import { releasePins as pins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { fixtures } from './fixtures.mjs';
import { projectPair } from './wire.mjs';
import { observeJson, stageModelFiles, traceAccepted, withScratch } from '../../../kit/host-replay.mjs';

const observer = fileURLToPath(new URL('./observe.mjs',import.meta.url));
const pin = readFileSync(new URL('../../../react.sha',import.meta.url),'utf8').trim();
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));

export async function observePair({source,mode}, id, mutant = '') {
  return observeJson(observer, [source, mode, id, mutant], mode, { timeout: 12000 });
}

const set = xs => '{' + xs.map(x => JSON.stringify(x)).join(', ') + '}';
export async function replayPair(id, observation) {
  return replayProjected(id,projectPair(observation));
}

async function replayProjected(id, word) {
  const {postponed,different} = fixtures[id];
  return withScratch('rtla-pair-', async scratch => {
    stageModelFiles(scratch, import.meta.url, ['../fizz/FizzStreamContract.tla',
      '../../l0/hydration/HydrationContract.tla', 'StreamReceipt.tla',
      'FizzHydrationContract.tla', 'TraceFizzHydration.tla', 'TraceFizzHydration.trace.cfg']);
    writeFileSync(join(scratch,'FizzHydrationObservation.tla'), `---- MODULE FizzHydrationObservation ----
Kind == "${postponed ? 'prelude' : 'live'}"
Regions == {"early","late"}
Available == {"early"}
Different == ${different ? '{"late"}' : '{}'}
Delivered == <<"early","late">>
Word == <<${word.map(({side,kind,regions}) => `[side |-> ${JSON.stringify(side)}, kind |-> ${JSON.stringify(kind)}, regions |-> ${set(regions)}]`).join(',\n')}>>
====
`);
    return traceAccepted(await checkModuleAsync('TraceFizzHydration.tla','TraceFizzHydration.trace.cfg',scratch),
      { rows: word.length, cursor: 'pos' });
  });
}

export async function verifyPair(source, id, {word,writers,host,snapshots}) {
  const {different, disposition} = fixtures[id];
  const recovered = different || disposition === 'handoff';
  const late = different ? 'different' : 'late';
  const waiting = {label:'waiting',latePublished:false,early:'early:1',late:null,earlyRetained:true,footerRetained:true,
    lateRetained:false,fallback:true,layouts:['opening','early'],clicks:['early'],errors:0};
  const settled = {...waiting,label:'settled',latePublished:disposition === 'content',late:late+':0',lateRetained:!recovered,
    fallback:false,layouts:['opening','early','late'],errors:Number(recovered)};
  assert.deepEqual(snapshots,[waiting,settled,
    {...settled,label:'interactive',late:late+':1',clicks:['early','late']}],
    'Settled pairing snapshot, retention, diagnostics, or delivery disagrees');
  const pinned = source === 'main';
  assert.deepEqual(writers,pinned ? [['open',0],[disposition === 'handoff' ? 'handoff' : 'publish',0]] : []);
  assert.deepEqual(host,pinned ? [
    ['commitHydratedSuspenseInstance','early'],
    [recovered ? 'clearSuspenseBoundary' : 'commitHydratedSuspenseInstance','late'],
  ] : []);
  const projected = projectPair(word,writers[0]?.[1]);
  assert.ok(await replayProjected(id,projected),'Joint stream and hydration word rejected by the public contract');
  // Replaying the public relation alone accepts many valid schedules. The
  // fixture must actually take its recorded branch and select while waiting.
  const server = (kind,...regions) => ({side:'server',kind,regions});
  const client = (kind,r) => ({side:'client',kind,regions:[r]});
  const receive = {side:'receive',kind:'',regions:[]};
  const opening = server('opening','late');
  const resumed = fixtures[id].postponed;
  const release = resumed ? server('continue','late')
    : disposition === 'handoff' ? server('abort') : server('available','late');
  const selected = projected.filter(e => e.kind === 'select');
  assert.deepEqual(selected,[client('select','late')],'Missing or repeated late selection');
  // The early layout can run before selection or inside the early click.
  const selection = projected.indexOf(selected[0]);
  assert.ok(selection < projected.findIndex(e => e.kind === 'deliver'),'Selection followed the early delivery');
  assert.deepEqual(projected.filter(e => e.kind !== 'select'),[
    ...(resumed ? [server('pause'),opening,server('saved','late')] : [opening]),
    receive,{side:'attach',kind:'',regions:[]},
    ...['begin','reuse','settle','deliver'].map(kind => client(kind,'early')),
    release,server(disposition,'late'),server('end'),receive,
    ...['begin',recovered ? 'replace' : 'reuse','settle','deliver'].map(kind => client(kind,'late')),
  ],'Paired word disagrees with fixture or settled observations');
  return {disposition,snapshots,...(pinned ? {writers,host} : {})};
}

export async function gradePairing(variant) {
  const {source,mode,hostMode} = variant;
  if (hostMode !== 'mutation') return [];
  return Promise.all(Object.keys(fixtures).map(async id => {
    const row = {id:['fizz-hydration',id,source,mode,hostMode].join('/'),
      sourceTag:'DERIVED',level:'MUST',...variant,...(source === 'main' ? {reactPairingSource:pin} : {release})};
    try {
      return {...row,status:'PASS',observed:await verifyPair(source,id,await observePair(variant,id))};
    } catch (error) {
      return {...row,status:'FAIL',finding:error.stderr?.trim() || error.message};
    }
  }));
}
