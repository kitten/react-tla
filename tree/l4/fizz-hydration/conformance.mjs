import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { fixtures } from './fixtures.mjs';
import { projectPair } from './wire.mjs';

const exec = promisify(execFile);
const observer = fileURLToPath(new URL('./observe.mjs',import.meta.url));
const pin = readFileSync(new URL('../../../react.sha',import.meta.url),'utf8').trim();
const pins = createRequire(import.meta.url)('../../../harness/package.json').dependencies;
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));

export async function observePair({source,mode}, id, mutant = '') {
  const {stdout} = await exec(process.execPath,[observer,source,mode,id,mutant],
    {env:{...process.env,NODE_ENV:mode},timeout:12000});
  return JSON.parse(stdout);
}

const set = xs => '{' + xs.map(x => JSON.stringify(x)).join(', ') + '}';
export async function replayPair(id, observation) {
  const word = projectPair(observation);
  const {postponed,different} = fixtures[id];
  const scratch = mkdtempSync(join(tmpdir(),'rtla-pair-'));
  try {
    for (const file of ['FizzStreamContract.tla','HydrationContract.tla','StreamReceipt.tla',
      'FizzHydrationContract.tla','TraceFizzHydration.tla','TraceFizzHydration.trace.cfg']) {
      writeFileSync(join(scratch,file),readFileSync(new URL(file,import.meta.url)));
    }
    writeFileSync(join(scratch,'FizzHydrationObservation.tla'), `---- MODULE FizzHydrationObservation ----
Kind == "${postponed ? 'prelude' : 'live'}"
Regions == {"early","late"}
Available == {"early"}
Different == ${different ? '{"late"}' : '{}'}
Delivered == <<"early","late">>
Word == <<${word.map(({side,kind,regions}) => `[side |-> ${JSON.stringify(side)}, kind |-> ${JSON.stringify(kind)}, regions |-> ${set(regions)}]`).join(',\n')}>>
====
`);
    const {status,output} = await checkModuleAsync('TraceFizzHydration.tla','TraceFizzHydration.trace.cfg',scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output);
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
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
  assert.ok(await replayPair(id,word),'Joint stream and hydration word rejected by the public contract');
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
