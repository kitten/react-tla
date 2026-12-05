import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { Script } from 'node:vm';
import { checkModuleAsync } from '../../../scripts/checker.mjs';
import { fixtures } from './fixtures.mjs';

const exec = promisify(execFile);
const observer = fileURLToPath(new URL('./observe.mjs', import.meta.url));
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const pins = createRequire(import.meta.url)('../../../harness/package.json').dependencies;
const release = Object.fromEntries(['react','react-dom','react-reconciler','scheduler'].map(k => [k,pins[k]]));

export async function observeFizz({source, mode}, fixture, mutant = '') {
  const {stdout} = await exec(process.execPath, [observer,source,mode,fixture,mutant],
    {env:{...process.env,NODE_ENV:mode}, timeout:15000});
  return JSON.parse(stdout);
}

const opening = /^<main data-fizz="opening">([\s\S]*?)<footer>opening ends<\/footer><\/main>/;
const fallback = /^<!--\$\?--><template id="B:([\da-f]+)"><\/template><em data-waiting="([a-z])">\2<\/em><!--\/\$-->/;
const inline = /^<!--\$--><strong data-content="([a-z])">\1<\/strong><!--\/\$-->/;
const payload = /^<div hidden id="S:([\da-f]+)"><strong data-content="([a-z])">\2<\/strong><\/div>/;
const script = /^<script>([\s\S]*?)<\/script>/;
const publish = /^\$RC\("B:([\da-f]+)","S:([\da-f]+)"\)/;
const handoff = /^\$RX\("B:([\da-f]+)","fixture-error"(?:,"(?:[^"\\\r\n]|\\[^\r\n])*"){0,3}\)/;
const clock = 'requestAnimationFrame(function(){$RT=performance.now()})';
const helper = /^\$R[VCX]=function\([a-z,]*\)\{/;
const helperToken = /"(?:[^"\\\r\n]|\\[^\r\n])*"|[{}]|[^{}"'\x60/\\]+/y;

// Consume the inert function definitions in the fixture wire format, not
// arbitrary JavaScript. A call after the closing brace is a new statement.
function helperEnd(code, start) {
  const token = new RegExp(helperToken);
  token.lastIndex = start;
  let depth = 1;
  while (depth) {
    const m = token.exec(code);
    assert.ok(m, 'Unrecognized or incomplete Fizz helper');
    if (m[0] === '{') depth++;
    if (m[0] === '}') depth--;
  }
  return token.lastIndex;
}

function* instructions(code) {
  // A syntax error anywhere prevents the entire classic script from running.
  // Parse without executing before projecting any wire instructions.
  new Script(code);
  code = code.trim();
  assert.ok(code, 'Empty Fizz script');
  while (code) {
    const p = publish.exec(code);
    const x = p ?? handoff.exec(code);
    const definition = helper.exec(code);
    let end;
    if (x) {
      yield {address:x[1], content:p?.[2]};
      end = x[0].length;
    } else if (definition) {
      end = helperEnd(code,definition[0].length);
    } else if (code.startsWith('$RB=[]')) {
      end = '$RB=[]'.length;
    } else if (code.startsWith(clock)) {
      end = clock.length;
    } else {
      assert.fail('Unrecognized Fizz script statement');
    }
    const rest = code.slice(end).trimStart();
    assert.ok(!rest || rest.startsWith(';'), 'Missing Fizz script statement separator');
    code = rest.replace(/^[;\s]+/, '');
  }
}

export function projectFizz(id, observation) {
  const fixture = fixtures[id];
  const word = [];
  const writers = [];
  const milestones = [];
  const addresses = new Map();
  const usedPayloads = new Set();
  const outstanding = new Set();
  let pendingPayload;
  let ended = false;
  const offer = (kind, regions = []) => word.push({kind,regions});
  const writer = (op, addr) => writers.push([op,parseInt(addr,16)]);
  const body = bytes => {
    while (bytes) {
      const m = opening.exec(bytes) ?? payload.exec(bytes) ?? script.exec(bytes);
      assert.ok(m, 'Unrecognized output or incomplete logical chunk');
      if (m[0].startsWith('<main')) {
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
        usedPayloads.add(m[1]);
        pendingPayload = {address:m[1], region:m[2]};
      } else {
        for (const {address,content} of instructions(m[1])) {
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
      let bytes = arg;
      while (observation[i+1]?.[0] === 'bytes') bytes += observation[++i][1];
      body(bytes);
    } else if (kind === 'prelude-end') {
      assert.equal(arg,true,'Prelude returned no continuation');
      offer('saved',[...outstanding]);
    } else if (kind === 'error' || kind === 'all-ready') {
      milestones.push(kind);
      if (kind === 'error') assert.equal(arg,'fixture stop');
    } else {
      offer(kind, ['available','continue'].includes(kind) ? [arg] : []);
      if (kind === 'failure') assert.equal(arg,'fixture stop');
      if (kind === 'failure' || kind === 'end') ended = true;
    }
  }
  assert.ok(ended && !pendingPayload, 'Missing stream termination or unfinished content');
  const stops = fixture.steps.some(([op]) => op === 'pause' || op === 'abort');
  assert.deepEqual(milestones.filter(m => m === 'error'),stops ? ['error'] : []);
  const fatal = fixture.blocked && stops;
  assert.deepEqual(milestones.filter(m => m === 'all-ready'),fatal ? [] : ['all-ready']);
  assert.deepEqual(word.filter(e => ['available','continue','opening-ready','pause','abort'].includes(e.kind)),
    fixture.steps.map(([kind, r]) => ({kind,regions:r ? [r] : []})));
  return {word,writers,milestones};
}

const set = xs => '{' + xs.map(x => JSON.stringify(x)).join(', ') + '}';
export async function replayFizz(id, word) {
  const fixture = fixtures[id];
  const scratch = mkdtempSync(join(tmpdir(),'rtla-fizz-'));
  try {
    for (const file of ['FizzStreamContract.tla','TraceFizzStream.tla','TraceFizzStream.trace.cfg']) {
      writeFileSync(join(scratch,file),readFileSync(new URL(file,import.meta.url)));
    }
    writeFileSync(join(scratch,'FizzStreamObservation.tla'), `---- MODULE FizzStreamObservation ----
Kind == "${fixture.prelude ? 'prelude' : 'live'}"
Regions == ${set(fixture.regions)}
InitiallyAvailable == ${set(fixture.ready ?? [])}
InitiallyOpenable == ${fixture.blocked ? 'FALSE' : 'TRUE'}
Word == <<${word.map(({kind,regions}) => `[kind |-> ${JSON.stringify(kind)}, regions |-> ${set(regions)}]`).join(',\n')}>>
====
`);
    const {status,output} = await checkModuleAsync('TraceFizzStream.tla','TraceFizzStream.trace.cfg',scratch);
    if (status === 12 && /Invariant NeverAccepted is violated/.test(output)) return true;
    if (status === 0 && /No error has been found/.test(output)) return false;
    throw new Error(output);
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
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
