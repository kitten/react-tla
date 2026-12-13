import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

requireFlightRunner(import.meta.url);

const archive = process.argv[2];
assert(archive, 'usage: pnpm flight r088-conformance -- <sealed q54 directory>');
const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').trim();
const model = fileURLToPath(new URL('../../tree/l4/flight-wire/FlightR088.tla', import.meta.url));
const cfg = model.replace(/\.tla$/, '.cfg');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = readFileSync(join(archive, 'SHA256SUMS'), 'utf8');
assert.equal(sha(manifest), 'bf379d2c2cb2ba389b1e53cf243f522d7f3fe3d8bdc1d6e7a29fd480b3b1cb71');
const step = (action, params, state) => ({action, ...(params.length ? {params} : {}), state});

function project(trace) {
  assert.equal(trace.pin, pin);
  assert.equal(trace.target, 'pin');
  assert.equal(trace.mode, 'production');
  assert.equal(trace.debugBytes, 0);
  assert.deepEqual(trace.ids, [0, 1, 2]);
  const events = name => trace.serverProbes.filter(e => e[0] === name).map(e => e.slice(1));
  assert.deepEqual(events('new'), [[0], [1], [2]]);
  const {rows} = trace;
  assert.deepEqual(rows.map(r => r.id), [0, ...trace.settleOrder]);
  assert.deepEqual(events('model'), rows.map(r => [r.id, r.body]));
  const recipes = rows.map(({id, body, line}) => {
    assert.equal(line, id.toString(16) + ':' + body + '\n');
    const json = JSON.parse(body);
    if (id === 0) {
      assert.deepEqual(Object.keys(json), ['label', 'branches']);
      assert(Array.isArray(json.branches) && json.branches.length === 2);
    } else {
      assert.equal(typeof json, 'string');
    }
    return {
      id, bytes: Buffer.byteLength(line),
      payload: id !== 0 ? json : {
        label: json.label,
        refs: json.branches.map(ref => {
          assert.match(ref, /^\$@[12]$/);
          return Number(ref.slice(2));
        }),
      },
    };
  });
  const live = trace.observations.filter(o => o.name.startsWith('live-'));
  assert.equal(live.length, 1);
  const {steps, probes, finalHTML, commitHistory} = live[0];
  assert.deepEqual(probes.filter(e => e[0] === 'row'), rows.map(r => ['row', r.id, 0, r.body]));
  assert.equal(probes.filter(e => e[0] === 'close').length, 1);

  let cursor = 0;
  let row = 0;
  let fragment = 0;
  let last = 'initial';
  const result = [
    {state: {published: [], cursor, closed: false}},
    step('Publish', [0], {published: recipes.slice(0, 1)}),
  ];
  for (const s of steps) {
    const state = {
      published: recipes.slice(0, Math.max(1, row + Number(s.kind === 'fragment' || s.kind === 'feed'))),
      cursor,
      closed: s.closed,
      root: {label: s.label, handles: s.root === 'fulfilled' ? recipes[0].payload.refs : []},
      values: s.branches.map(b => b.kind === 'fulfilled' ? b.value : ''),
    };
    if (s.kind === 'fragment' || s.kind === 'feed') {
      const {line, id} = rows[row];
      assert.equal(s.slot, id);
      if (row && last !== 'fragment') result.push(step('Publish', [id], {published: recipes.slice(0, row + 1)}));
      // Exactly the archive author's four PassThrough writes, including
      // the UTF-8 interior cut in the root and the isolated LF.
      const bytes = Buffer.from(line);
      const start = bytes.indexOf(0xf0);
      const split = start < 0 ? Math.floor(bytes.length / 2) : start + 1;
      const cuts = [1, split, bytes.length - 1, bytes.length];
      assert.equal(s.kind === 'feed', fragment === 3);
      const next = cursor + cuts[fragment] - (cuts[fragment - 1] ?? 0);
      assert(next > cursor);
      cursor = next;
      fragment++;
      result.push(step('Receive', [cursor], {cursor, published: state.published}));
      if (s.kind === 'feed') {
        row++;
        fragment = 0;
      }
    } else if (s.kind === 'demand') {
      result.push(step('Demand', [s.slot], {}));
    } else if (s.kind === 'end') {
      result.push(step('End', [], {}));
    } else {
      assert.equal(s.kind, 'root');
    }
    state.cursor = cursor;
    const leaves = [...s.html.matchAll(/<span>([^<]*)<\/span>|<i>pending-[12]<\/i>/g)];
    if (s.html) {
      assert.equal(leaves.length, 2);
      assert.equal(s.html, '<main><h1>' + s.label + '</h1>' + leaves.map(m => m[0]).join('') + '</main>');
    }
    state.visible = s.html ? leaves.map(m => m[1] ?? '') : ['', ''];
    result.push({state});
    last = s.kind;
  }
  assert.equal(row, 3);
  assert.equal(last, 'end');
  assert.equal(steps.at(-1).html, finalHTML);
  return {result, finalHTML, commitHistory, artifacts: trace.artifacts};
}

const scratch = mkdtempSync(join(tmpdir(), 'flight-r088-'));
function conform(label, trace, expected = 0) {
  const path = join(scratch, label + '.jsonl');
  writeFileSync(path, trace.map(o => JSON.stringify(o)).join('\n') + '\n');
  const run = spawnSync('pnpm', ['--config.verify-deps-before-run=false', '--offline', 'exec',
    'everystate', 'conform', '-config', cfg, '-hidden', '5', '-stutter', '-trace', path, model],
    {encoding: 'utf8', timeout: 120_000});
  assert.ifError(run.error);
  assert.equal(run.status, expected, label + '\n' + run.stdout + run.stderr);
  console.log(label + ' (exit ' + expected + '): ' + (run.stdout || run.stderr).trim().split('\n')[0]);
}

try {
  const pair = ['', '-reverse'].map(suffix => {
    const name = 'replay-final/pin-production' + suffix + '.json';
    const bytes = readFileSync(join(archive, name));
    assert(manifest.split('\n').includes(sha(bytes) + '  ' + name));
    const run = project(JSON.parse(bytes));
    conform(suffix ? 'pin-right-left' : 'pin-left-right', run.result);
    return run;
  });
  assert.deepEqual(pair[0].artifacts, pair[1].artifacts);
  assert.equal(pair[0].finalHTML, pair[1].finalHTML);
  assert.deepEqual(pair.map(o => o.commitHistory), ['1,2', '2,1']);
  console.log('Primary tree: ' + pair[0].finalHTML);
  console.log('History control: ' + pair.map(o => o.commitHistory).join(' vs '));

  const early = structuredClone(pair[0].result);
  const firstRead = early.findIndex(o => o.action === 'Receive');
  early[firstRead + 1].state.root = {label: '$🍐', handles: [1, 2]};
  conform('reject-root-before-lf', early, 20);

  const earlyEnd = structuredClone(pair[0].result);
  earlyEnd.splice(firstRead + 1, 0, step('End', [], {cursor: 1, closed: true}));
  conform('reject-eof-before-drain', earlyEnd, 20);

  conform('model-only-late-pipe-coalesced-receipt-and-post-eof-demand', [
    {state: {piped: false, cursor: 0}},
    step('Publish', [0], {piped: false}),
    step('Publish', [2], {piped: false}),
    step('Publish', [1], {piped: false}),
    step('Pipe', [], {}),
    step('Receive', [67], {}),
    step('End', [], {demanded: [], root: {label: '', handles: []}}),
    step('ReadRoot', [], {}),
    step('Demand', [2], {}),
    step('Demand', [1], {}),
    step('Fulfill', [2], {values: ['', '$right']}),
    step('Commit', [2], {}),
    step('Fulfill', [1], {values: ['left', '$right']}),
    step('Commit', [1], {visible: ['left', '$right'], closed: true}),
  ]);
} finally {
  rmSync(scratch, {recursive: true, force: true});
}
