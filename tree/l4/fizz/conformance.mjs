import { releasePins as pins } from '../../../harness/release-pins.mjs';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkModuleAsync } from '../../../src/checker/checker.mjs';
import { fixtures, scenarios } from './fixtures.mjs';
import { instructions } from './instructions.mjs';
import { observeJson, stageModelFiles, traceAccepted, withScratch } from '../../../kit/host-replay.mjs';

const observer = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));

export async function observeFizz({source, mode}, fixture, mutant = '') {
  return observeJson(observer, [source, mode, fixture, mutant], mode);
}

const opening = /^<main data-fizz="opening">([\s\S]*?)<footer>opening ends<\/footer><\/main>/;
const fallback = /^<!--\$\?--><template id="B:([\da-f]+)"><\/template><em data-waiting="([a-z])">\2<\/em><!--\/\$-->/;
const inline = /^<!--\$--><strong data-content="([a-z])">\1<\/strong><!--\/\$-->/;
const payload = /^<div hidden id="S:([\da-f]+)"><strong data-content="([a-z])">\2<\/strong><\/div>/;
const script = /^<script>([\s\S]*?)<\/script>/;
export function projectFizz(id, observation) {
  const fixture = scenarios[id];
  const word = [];
  const writers = [];
  const milestones = [];
  const addresses = new Map();
  const usedPayloads = new Set();
  const outstanding = new Set();
  const available = new Set(fixture.ready);
  let opened = false;
  let saved = false;
  let pendingPayload;
  let ended = false;
  const offer = (kind, regions = []) => word.push({kind,regions});
  const writer = (op, addr) => writers.push([op,parseInt(addr,16)]);
  const body = bytes => {
    while (bytes) {
      const m = opening.exec(bytes) ?? payload.exec(bytes) ?? script.exec(bytes);
      assert.ok(m, 'Unrecognized output or incomplete logical chunk');
      if (m[0].startsWith('<main')) {
        opened = true;
        let children = m[1];
        const regions = [];
        const open = [];
        while (children) {
          const f = fallback.exec(children);
          const c = f ?? inline.exec(children);
          assert.ok(c, 'Unrecognized opening boundary');
          regions.push(f ? f[2] : c[1]);
          if (f) {
            assert.ok(!addresses.has(f[1]), 'Repeated boundary address');
            addresses.set(f[1], f[2]);
            outstanding.add(f[2]);
            open.push(f[2]);
            writer('open', f[1]);
          }
          children = children.slice(c[0].length);
        }
        assert.deepEqual(regions,fixture.regions,'Opening boundary order or content differs');
        offer('opening',open);
      } else if (m[0].startsWith('<div')) {
        assert.ok(!pendingPayload && !usedPayloads.has(m[1]), 'Overwritten or repeated content address');
        assert.ok(addresses.size, 'Content bytes arrived before the opening');
        assert.ok(available.has(m[2]), 'Content bytes arrived before region availability');
        usedPayloads.add(m[1]);
        pendingPayload = {address:m[1], region:m[2]};
      } else {
        assert.ok(opened, 'Script arrived before the opening');
        for (const {address,content} of instructions(m[1],'fixture-error')) {
          assert.ok(addresses.has(address), 'Instruction names an unannounced boundary address');
          const region = addresses.get(address);
          if (content !== undefined) {
            assert.deepEqual(pendingPayload,{address:content,region},'Publication has no matching preceding content');
            pendingPayload = undefined;
          } else assert.equal(pendingPayload,undefined,'Handoff interrupted content');
          outstanding.delete(region);
          offer(content === undefined ? 'handoff' : 'content',[region]);
          writer(content === undefined ? 'handoff' : 'publish',address);
        }
      }
      bytes = bytes.slice(m[0].length);
    }
  };

  for (let i = 0; i < observation.length; i++) {
    const [kind,arg] = observation[i];
    assert.ok(!ended, 'Observation after stream termination');
    if (kind === 'bytes') {
      assert.ok(!saved, 'Output between prelude end and continuation');
      let bytes = arg;
      while (observation[i+1]?.[0] === 'bytes') bytes += observation[++i][1];
      body(bytes);
    } else if (kind === 'prelude-end') {
      assert.equal(arg,true,'Prelude returned no continuation');
      saved = true;
      offer('saved',[...outstanding]);
    } else if (kind === 'error' || kind === 'all-ready') {
      milestones.push(kind);
      if (kind === 'error') assert.equal(arg,'fixture stop');
    } else {
      assert.ok(['available','continue','opening-ready','pause','abort','failure','end'].includes(kind),
        'Stream output must come from observed bytes or prelude end');
      if (kind === 'continue') saved = false;
      const ready = kind === 'available' || kind === 'continue';
      if (ready && arg !== undefined) available.add(arg);
      const regional = ready || kind === 'abort' || kind === 'pause';
      offer(kind, regional && arg !== undefined ? [arg] : []);
      if (kind === 'failure') assert.equal(arg,'fixture stop');
      if (kind === 'failure' || kind === 'end') ended = true;
    }
  }
  assert.ok(ended && !pendingPayload, 'Missing stream termination or unfinished content');
  const stops = fixture.steps.some(([op]) => op === 'pause' || op === 'abort');
  assert.deepEqual(milestones.filter(m => m === 'error'),Array(fixture.errors ?? Number(stops)).fill('error'));
  const fatal = fixture.blocked && stops;
  assert.deepEqual(milestones.filter(m => m === 'all-ready'),fatal ? [] : ['all-ready']);
  assert.deepEqual(word.filter(e => ['available','continue','opening-ready','pause','abort'].includes(e.kind)),
    fixture.steps.map(([kind, r]) => ({kind,regions:r ? [r] : []})));
  return {word,writers,milestones};
}

const set = xs => '{' + xs.map(x => JSON.stringify(x)).join(', ') + '}';
export async function replayFizz(id, word) {
  const fixture = scenarios[id];
  return withScratch('rtla-fizz-', async scratch => {
    stageModelFiles(scratch, import.meta.url, ['FizzStreamContract.tla','TraceFizzStream.tla','TraceFizzStream.trace.cfg']);
    writeFileSync(join(scratch,'FizzStreamObservation.tla'), `---- MODULE FizzStreamObservation ----
Kind == "${fixture.prelude ? 'prelude' : 'live'}"
Regions == ${set(fixture.regions)}
InitiallyAvailable == ${set(fixture.ready ?? [])}
InitiallyOpenable == ${fixture.blocked ? 'FALSE' : 'TRUE'}
Word == <<${word.map(({kind,regions}) => `[kind |-> ${JSON.stringify(kind)}, regions |-> ${set(regions)}]`).join(',\n')}>>
====
`);
    return traceAccepted(await checkModuleAsync('TraceFizzStream.tla','TraceFizzStream.trace.cfg',scratch),
      { rows: word.length, cursor: 'pos' });
  });
}

export async function verifyFizz(source, id, {observation,calls}) {
  const {word,writers,milestones} = projectFizz(id,observation);
  assert.ok(await replayFizz(id,word),'Fizz stream word rejected by the public contract');
  assert.deepEqual(calls,source === 'main' ? writers : [], 'Pinned Fizz writers and received bytes disagree');
  return {word,milestones,...(source === 'main' ? {calls} : {})};
}

export async function gradeFizz(variant) {
  const {source,hostMode} = variant;
  // Server does not use either client host strategy. Grade once per build/mode.
  if (hostMode !== 'mutation') return [];
  return Promise.all(Object.keys(fixtures).map(async fixture => {
    const row = {id:['fizz',fixture,source,variant.mode,hostMode].join('/'),
      sourceTag:'DERIVED',level:'MUST',...variant,
      ...(source === 'main' ? {reactFizzSource:pin} : {release})};
    try {
      const observed = await verifyFizz(source,fixture,await observeFizz(variant,fixture));
      return {...row,status:'PASS',observed};
    } catch (error) {
      return {...row,status:'FAIL',finding:error.stderr?.trim() || error.message};
    }
  }));
}
