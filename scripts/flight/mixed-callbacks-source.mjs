import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PassThrough } from 'node:stream';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { fixture, profiles } from '../flight-mixed-iterator-fixture.mjs';
import { loadProductionFlight } from '../flight-production-replay.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, report, selection] = process.argv.slice(2);
assert(artifacts && report && [undefined, '--pair'].includes(selection), 'usage: pnpm flight mixed-callbacks-source -- <pinned .react> <new report dir> [--pair]');
const flight = loadProductionFlight(artifacts);
const dir = resolve(report);
mkdirSync(dir);
const capture = fileURLToPath(new URL('./mixed-iterators-source.mjs', import.meta.url));
const models = fileURLToPath(new URL('../../tree/l4/flight-wire/', import.meta.url));
const bin = fileURLToPath(new URL('../../node_modules/.bin/everystate', import.meta.url));
assert.match(execFileSync(bin, ['-h'], { encoding: 'utf8', timeout: 2000 }), /^everystate 0\.4\.7 /);
const deadline = Date.now() + 120_000;
function conform(name, trace, expected = 0, paired = false) {
  const file = resolve(dir, name + '.jsonl');
  writeFileSync(file, trace.map(e => JSON.stringify(e)).join('\n') + '\n');
  const remaining = deadline - Date.now();
  assert(remaining > 0);
  const run = spawnSync(bin, ['conform', '-hidden', '0', '-trace', file, paired ? 'FlightMixedCallbackPair' : 'FlightMixedCallbacks'],
    { cwd: models, encoding: 'utf8', timeout: Math.min(8000, remaining), killSignal: 'SIGKILL' });
  const log = run.stdout + run.stderr;
  writeFileSync(resolve(dir, name + '.log'), log);
  assert.ifError(run.error);
  assert.equal(run.status, expected, log);
  if (expected) assert.match(log, /Trace does not conform.*cannot be matched/);
}

async function replay(profile, handles, word, bytes, mode, nativeTarget, nativeTiming, paired) {
  const { rows, rootLength, blocks } = word;
  const input = new PassThrough();
  const root = flight.createFromNodeStream(input, flight.manifest);
  const trace = [{ state: { Profile: profile, ...(paired && { pair: paired.kind }) } }];
  const seen = [];
  let offset = 0, closes = 0;
  const delivered = [], selected = [], sites = [];
  const pos = handles.map(() => 0);
  const frozen = handles.map(() => 0);
  const writes = handles.map(() => 0);
  let regs = 0;
  let adoption = 0, job = 'idle', reaction = [];
  let nativeResult;
  const jobs = ['idle', 'idle'], queue = [], results = [[], []];
  const pairValues = [], pairPromises = [], observedOrder = [];
  let active = false;
  let actualResult;
  const reject = e => { throw e; };
  const snap = (action, state = {}) => trace.push({
    action: paired && ['Root', 'Issue', 'Attach', 'End'].includes(action) ? 'Caller' : action,
    state: structuredClone({ selected, regs, delivered, adoption, job, reaction, ...(paired && { jobs, queue, results }), ...state }),
  });
  globalThis.__rtlaFlightClient = (event, ...args) => {
    if (event === 'row') seen.push(args);
    if (event === 'close') closes++;
  };
  let carried = 0;
  const feed = row => {
    // The empty length row dispatches when the parser sees one more byte.
    const lookahead = Number(row.tag === 'T'.charCodeAt(0) && row.body === '');
    const end = offset + row.bytes.length - carried + lookahead;
    assert(end <= bytes.length && input.write(bytes.subarray(offset, end)));
    offset = end;
    carried = lookahead;
    assert.deepEqual(seen.splice(0), [[row.id, row.tag, row.body]]);
  };
  try {
    rows.slice(0, rootLength).forEach(row => feed(row));
    const decoded = await root;
    assert.deepEqual(Object.keys(decoded), handles.map((_, i) => 'f' + (i + 1)));
    snap('Root', { root: true });
    const program = handles.flatMap((handle, h) => {
      const instance = decoded['f' + (h + 1)];
      const readers = handle.calls.map(n => ({
        n, reader: instance[Symbol.asyncIterator](),
      }));
      assert.equal(readers[0].reader === instance, !handle.repeat);
      assert.equal(new Set(readers.map(r => r.reader)).size, readers.length);
      if (profile === 'X-alt' && h === 0) readers.reverse();
      return readers.flatMap(({ n, reader }) =>
        Array.from({ length: n }, (_, i) => ({ reader, h, k: i + 1 })));
    });
    const second = profile === 'X-main' ? 3 : profile === 'X-alt' ? 4 : 0;
    const firstWrite = handles[0].repeat ? 1 : 2;
    const issueUntil = count => {
      while (sites.length < count) {
        const { reader, h, k } = program[sites.length];
        const chunk = reader.next();
        const fast = frozen[h] > 0 && k > frozen[h];
        if (fast) assert.equal(chunk.status, 'fulfilled');
        if (frozen[h] === 0 && k > writes[h]) assert.equal(chunk.status, 'pending');
        else assert.notEqual(chunk.status, 'pending');
        const key = fast ? [0, sites.length + 1] : [h + 1, k];
        for (const old of sites) assert.equal(chunk === old.chunk,
          key[0] === old.key[0] && key[1] === old.key[1]);
        sites.push({ chunk, h, k, fast, key });
        selected.push(fast ? 0 : k);
        snap('Issue');
      }
    };

    function record(id, site, receiver, args) {
      assert.equal(receiver, undefined);
      assert.equal(args.length, 1);
      assert.deepEqual(args[0], { done: false, value: handles[0].items[0] });
      actualResult ??= args[0];
      assert.equal(args[0], actualResult);
      assert.equal(args[0], site.chunk.value);
      assert.equal(site.chunk, sites[0].chunk);
      delivered.push([id, site.key, handles[0].repeat ? '11' : 'record-A']);
    }

    const attachUntil = count => {
      while (regs < count) {
        const id = ++regs;
        const site = sites[id === 2 ? second : 0];
        const before = delivered.length;
        const ready = pos[0] >= firstWrite;
        assert.equal(site.chunk.then(function (...args) {
          record(id, site, this, args);
          if (id === 1) {
            active = true;
            assert.equal(site.chunk.then(function (...nested) {
              assert(active);
              record(0, site, this, nested);
            }, reject), undefined);
            assert.equal(delivered.at(-1)[0], 0);
            active = false;
            record(4, site, this, args);
          }
          return 'ignored';
        }, reject), undefined);
        assert.equal(delivered.length - before, ready ? (id === 1 ? 3 : 1) : 0);
        snap('Attach');
      }
    };

    const terminal = handles[0].items.length;
    const surplus = profile === 'X-main' ? 5 : terminal + 1;
    const target = { yield: 0, peer: second, terminal, surplus }[nativeTarget];
    const write = target === 0 || target === second ? firstWrite : blocks[0].reduce((sum, size) => sum + size, 0);

    function schedule() {
      adoption = target + 1;
      const chunk = sites[target].chunk;
      const promise = Promise.resolve(chunk);
      assert.notEqual(promise, chunk);
      assert.equal(Object.getPrototypeOf(promise), Promise.prototype);
      assert(promise.then(function (...args) {
        assert.equal(this, undefined);
        assert.equal(args.length, 1);
        assert.equal(nativeResult, undefined);
        nativeResult = args[0];
      }, reject) instanceof Promise);
      assert.equal(nativeResult, undefined);
      job = 'scheduled';
      snap('Schedule');
    }

    async function reactionFence() {
      await Promise.resolve();
      assert.equal(job, 'queued');
      const site = sites[target];
      const { items, ret } = handles[0];
      const done = site.k > items.length;
      const value = !done ? items[site.k - 1] : site.k === items.length + 1 ? ret : undefined;
      const ownsValue = value !== undefined || site.fast;
      assert.deepEqual(nativeResult, ownsValue ? { done, value } : { done });
      assert.equal(Object.hasOwn(nativeResult, 'value'), ownsValue);
      let same;
      assert.equal(site.chunk.then(v => { same = v; }, reject), undefined);
      assert.equal(nativeResult, same);
      for (const peer of sites) {
        if (peer === site || peer.h !== site.h || peer.k !== site.k) continue;
        assert.equal(peer.chunk.then(v => { same = v; }, reject), undefined);
        assert.equal(nativeResult === same, peer.chunk === site.chunk);
      }
      if (!done && actualResult !== undefined) assert.equal(nativeResult, actualResult);
      const label = !done ? (handles[0].repeat ? '11' : 'record-A') :
        value === undefined ? 'undefined' : typeof value === 'object' ? 'record-return' : String(value);
      reaction = [site.key, [done, label, ownsValue]];
      job = 'reacted';
      snap('J2');
    }

    async function readyAssimilationFence() {
      // J1 is enqueued by resolve before this fence. On the ready route it
      // queues J2 behind the fence.
      await Promise.resolve();
      assert.equal(job, 'scheduled');
      assert.equal(nativeResult, undefined);
      job = 'queued';
      snap('J1');
      await reactionFence();
    }

    const pairTargets = [0, paired?.kind === 'alias' ? second : program.findIndex(s => s.h === 1)];
    const pairReady = id => {
      const { h } = sites[pairTargets[id - 1]];
      return pos[h] >= (h === 0 ? firstWrite : blocks[h][0]);
    };
    function schedulePair(id) {
      const chunk = sites[pairTargets[id - 1]].chunk;
      const promise = Promise.resolve(chunk);
      assert.notEqual(promise, chunk);
      assert.equal(Object.getPrototypeOf(promise), Promise.prototype);
      assert(!pairPromises.includes(promise));
      pairPromises.push(promise);
      promise.then(function (...args) {
        assert.equal(this, undefined);
        assert.equal(args.length, 1);
        assert(!Object.hasOwn(pairValues, id));
        pairValues[id] = args[0];
        observedOrder.push(id);
      }, reject);
      assert(!Object.hasOwn(pairValues, id));
      jobs[id - 1] = 'scheduled';
      queue.push(['J1', id]);
      snap('PairSchedule');
    }

    async function drainPair() {
      let consumed = observedOrder.length;
      while (queue.length) {
        // Jobs already queued run before this fence. Jobs enqueued by
        // that batch can only run on a later turn, after this fence.
        const batch = [...queue];
        await Promise.resolve();
        const ran = observedOrder.slice(consumed);
        assert.deepEqual(ran, batch.filter(([kind]) => kind === 'J2').map(([, id]) => id));
        consumed += ran.length;
        for (const [kind, id] of batch) {
          queue.shift();
          if (kind === 'J1') {
            assert(!Object.hasOwn(pairValues, id));
            jobs[id - 1] = pairReady(id) ? 'queued' : 'waiting';
            if (jobs[id - 1] === 'queued') queue.push(['J2', id]);
            snap('PairJ1');
          } else {
            const site = sites[pairTargets[id - 1]];
            const { items, ret } = handles[site.h];
            const done = items.length === 0, value = done ? ret : items[0];
            const own = value !== undefined;
            const result = pairValues[id];
            assert.deepEqual(result, own ? { done, value } : { done });
            assert.equal(Object.hasOwn(result, 'value'), own);
            jobs[id - 1] = 'reacted';
            const label = value === undefined ? 'undefined' : typeof value === 'object' ? 'record-A' :
              typeof value === 'string' ? 'long' : String(value);
            results[id - 1] = [site.key, [done, label, own]];
            snap('PairJ2');
          }
        }
      }
    }

    if (mode !== 'late' && mode !== 'recipe') {
      issueUntil(mode === 'retained' ? second : program.length);
      // retained calls only the first reader on f1 before C, not its peer.
      attachUntil(mode === 'pending' ? 3 : 1);
      assert.equal(sites[0].chunk.status, 'pending');
    }

    if (paired && mode !== 'late') {
      schedulePair(1);
      if (paired.timing !== 'staggered') schedulePair(2);
      if (paired.timing !== 'before-j1') await drainPair();
    }

    if (nativeTiming === 'pending' || nativeTiming === 'before-j1') {
      schedule();
      if (nativeTiming === 'pending') {
        // Keep this first fence in the driver. Returning from an async
        // helper here would put an extra turn between the fence and dispatch.
        await Promise.resolve();
        assert.equal(nativeResult, undefined);
        job = 'waiting';
        snap('J1');
      }
    }

    let n = rootLength;
    for (const h of word.order ?? blocks.map((_, i) => i)) {
      const sizes = blocks[h];
      for (const [block, size] of sizes.entries()) {
        for (let i = 0; i < size; i++) {
          const before = delivered.length;
          const row = rows[n++];
          feed(row);
          pos[h]++;
          if (i === size - 1) writes[h]++;
          if (block === sizes.length - 1 && i === size - 1) {
            assert.equal(rows[n - 1].tag, 'C'.charCodeAt(0));
            frozen[h] = Math.max(sizes.length, ...sites.filter(s => s.h === h).map(s => s.k));
          }
          const selectedWrite = h === 0 && pos[h] === firstWrite;
          assert.equal(delivered.length - before, selectedWrite && regs ? regs + 2 : 0);
          const adoptionWrite = nativeTarget && h === 0 && pos[h] === write;
          if (adoptionWrite && job === 'waiting') job = 'queued';
          assert.equal(nativeResult !== undefined, job === 'reacted');
          if (paired) {
            for (const id of [1, 2]) if (jobs[id - 1] === 'waiting' && pairReady(id)) {
              jobs[id - 1] = 'queued';
              queue.push(['J2', id]);
            }
            assert.equal(observedOrder.length, jobs.filter(j => j === 'reacted').length);
          }
          snap(paired ? 'PairDispatch' : 'Dispatch', { pos, frozen });
          if (paired && queue.length && paired.timing !== 'before-j1') await drainPair();
          if (adoptionWrite) {
            if (nativeTiming === 'pending') await reactionFence();
            if (nativeTiming === 'before-j1') await readyAssimilationFence();
            if (nativeTiming === 'ready') {
              issueUntil(program.length);
              schedule();
              await readyAssimilationFence();
            }
          }
          if (selectedWrite && mode === 'split') attachUntil(3);
          if (selectedWrite && mode === 'recipe') {
            issueUntil(program.length);
            if (!(adoptionWrite && nativeTiming === 'ready')) {
              assert.equal(sites[0].chunk.status, 'resolved_model');
            }
            attachUntil(3);
          }
        }
      }
    }
    assert.equal(offset, bytes.length);
    if (paired && queue.length) await drainPair();
    const end = finished(input, { signal: AbortSignal.timeout(3000) });
    input.end();
    await end;
    assert.equal(closes, 1);
    snap('End', { eof: true });
    issueUntil(program.length);
    if (mode === 'late') assert.equal(sites[0].chunk.status, 'resolved_model');
    if (paired && (mode === 'late' || paired.timing === 'staggered')) {
      if (mode === 'late') schedulePair(1);
      schedulePair(2);
      await drainPair();
    }
    if (nativeTiming === 'late') {
      schedule();
      await readyAssimilationFence();
    }
    attachUntil(3);
    if (nativeTarget) {
      assert.equal(job, 'reacted');
      if (target === 0 || target === second) assert.equal(nativeResult, actualResult);
    }
    assert.deepEqual(delivered.map(e => e[0]), [1, 0, 4, 2, 3]);
    if (paired) {
      const secondWins = paired.kind === 'compete' && word.order && paired.timing === 'pending';
      assert.deepEqual(observedOrder, secondWins ? [2, 1] : [1, 2]);
      assert.deepEqual(jobs, ['reacted', 'reacted']);
      assert.equal(pairValues[1], actualResult);
      assert.equal(pairValues[1] === pairValues[2], paired.kind === 'alias');
    }

    // Read observations after the matched program. These probes cannot influence
    // which cell was selected or when a checked callback ran.
    const observations = [];
    for (const s of sites) {
      let result;
      s.chunk.then(v => { result = v; }, reject);
      if (paired) for (const [i, target] of pairTargets.entries()) {
        assert.equal(pairValues[i + 1] === result, sites[target].chunk === s.chunk);
      }
      const { items, ret } = handles[s.h];
      assert.deepEqual([result.done, result.value],
        [s.k > items.length, s.k <= items.length ? items[s.k - 1] :
          s.k === items.length + 1 ? ret : undefined]);
      if (s.k > items.length + 1) assert.equal(Object.hasOwn(result, 'value'), s.fast);
      for (const other of observations) assert.equal(other.result === result, other.chunk === s.chunk);
      observations.push({ chunk: s.chunk, result });
    }
    return trace;
  } finally {
    delete globalThis.__rtlaFlightClient;
    input.destroy();
  }
}

for (const [profile, handles] of Object.entries(profiles)) {
  const word = fixture(handles);
  const bytes = Buffer.from(execFileSync(process.execPath, ['--conditions=react-server',
    capture, artifacts, dir, bin, profile], { encoding: 'utf8', timeout: 8000 }), 'base64');
  assert.deepEqual(bytes, Buffer.concat(word.rows.map(r => r.bytes)), profile);
  if (selection === '--pair') {
    // Rearrange whole producer jobs for a client-side replay. The bytes
    // and IDs come from the verified field-order capture, not a new capture.
    let index = word.rootLength;
    const perHandle = word.blocks.map(sizes => {
      const start = index;
      index += sizes.reduce((sum, size) => sum + size, 0);
      return word.rows.slice(start, index);
    });
    const order = handles.map((_, i) => i);
    [order[0], order[1]] = [1, 0];
    const reversed = { ...word, order,
      rows: [...word.rows.slice(0, word.rootLength), ...order.flatMap(h => perHandle[h])] };
    const reverseBytes = Buffer.concat(reversed.rows.map(r => r.bytes));
    for (const kind of ['compete', ...(handles[0].repeat ? ['alias'] : [])]) {
      for (const timing of ['pending', 'before-j1', 'late', kind === 'alias' ? 'staggered' : 'sibling-first']) {
        const reverse = timing === 'sibling-first';
        const name = [profile, kind, timing].join('-');
        const trace = await replay(profile, handles, reverse ? reversed : word, reverse ? reverseBytes : bytes,
          timing === 'late' ? 'late' : 'pending', undefined, undefined,
          { kind, timing: reverse ? 'pending' : timing });
        conform(name, trace, 0, true);
        if (profile === 'X-main' && timing === 'pending') {
          const changed = structuredClone(trace);
          const step = changed.find(e => e.action === 'PairJ2' && e.state.jobs[1] === 'reacted');
          if (kind === 'compete') step.state.results[1] = step.state.results[0];
          else step.state.results[1] = [];
          conform('rejected-pair-' + kind, changed, 20, true);
        }
        console.log(name, 'pinned callback pair conforms');
      }
    }
    continue;
  }
  for (const mode of ['pending', 'split', 'recipe', 'late', ...(profile.startsWith('X') ? ['retained'] : [])]) {
    const trace = await replay(profile, handles, word, bytes, mode);
    conform(profile + '-' + mode, trace);
    if (profile === 'x-main' && mode === 'pending') {
      const reordered = structuredClone(trace);
      const wake = reordered.find(e => e.state?.delivered?.length === 5);
      [wake.state.delivered[1], wake.state.delivered[2]] =
        [wake.state.delivered[2], wake.state.delivered[1]];
      conform('rejected-nested-order', reordered, 20);
    }
    if (profile === 'X-main' && mode === 'late') {
      const alias = structuredClone(trace);
      const fast = alias.find(e => e.action === 'Issue' && e.state.selected.length === 6);
      fast.state.selected[5] = 3;
      conform('rejected-fast-as-retained', alias, 20);
    }
    console.log(profile, mode, 'pinned direct callbacks conform');
  }
  for (const target of ['yield', 'terminal', 'surplus', ...(handles[0].repeat ? ['peer'] : [])]) {
    for (const [timing, mode] of [
      ['pending', 'pending'], ['before-j1', 'split'], ['ready', 'recipe'], ['late', 'late'],
      ...(profile === 'X-main' && target === 'surplus' ? [['late', 'retained']] : []),
    ]) {
      const name = [profile, target, timing, mode].join('-');
      const trace = await replay(profile, handles, word, bytes, mode, target, timing);
      conform(name, trace);
      if (profile === 'X-main' && target === 'peer' && timing === 'pending') {
        const early = structuredClone(trace);
        const j1 = early.find(e => e.action === 'J1');
        j1.state.reaction = [[1, 1], [false, '11', true]];
        conform('rejected-reaction-in-j1', early, 20);
      }
      if (profile === 'X-main' && target === 'surplus' && timing === 'late' && mode === 'late') {
        const alias = structuredClone(trace);
        alias.find(e => e.action === 'J2').state.reaction[0] = [1, 3];
        conform('rejected-native-fast-alias', alias, 20);
      }
      console.log(name, 'pinned native callbacks conform');
    }
  }
}
