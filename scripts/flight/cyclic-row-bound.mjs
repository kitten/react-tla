import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { finished } from 'node:stream/promises';
import { setImmediate } from 'node:timers/promises';
import { checkBranchingRows, checkCyclicRows } from '../../harness/flight-wire-cycle.mjs';
import { checkMulticycleRows } from '../../harness/flight-wire-multicycle.mjs';
import { loadProductionFlight, rows, until } from '../flight-production-replay.mjs';

import faults from '../../tree/l4/flight-wire/flight-wire.mutants.mjs';

requireFlightRunner(import.meta.url);

const [artifacts, checker] = process.argv.slice(2);
assert(artifacts && checker,
  'usage: pnpm flight cyclic-row-bound --mode production -- <pinned .react directory> <everystate binary>');
assert.match(execFileSync(checker, ['--version'], { encoding: 'utf8' }), /everystate 0\.4\.7\b/);
const runtime = loadProductionFlight(artifacts);

async function checkSelfRow() {
  const knot = [];
  knot.push(knot);
  const buffers = [];
  const sink = new Writable({
    write(bytes, _, done) {
      buffers.push(Buffer.from(bytes));
      done();
    },
  });
  const produced = finished(sink);
  runtime.renderToPipeableStream({ knot, alias: knot }, {}, {
    onError(error) { sink.destroy(error); },
  }).pipe(sink);
  await produced;
  const bytes = Buffer.concat(buffers);
  const captured = rows(bytes);
  assert.equal(captured.length, 1);
  assert.deepEqual(captured[0].bytes, bytes);
  assert.equal(captured[0].id, 0);
  assert.deepEqual(JSON.parse(captured[0].payload), { knot: ['$0:knot'], alias: '$0:knot' });

  // Cut once at each byte boundary and issue the first demand at each
  // of the four checkpoints for that cut.
  const schedules = [];
  for (let cut = 1; cut < bytes.length; cut++) {
    for (const demand of ['before', 'partial', 'complete', 'eof']) {
      const input = new PassThrough();
      const handle = runtime.createFromNodeStream(input, runtime.manifest);
      let result, failure;
      const read = () => {
        Promise.resolve(handle).then(value => { result = value; }, error => { failure = error; });
      };
      if (demand === 'before') read();
      input.write(bytes.subarray(0, cut));
      if (demand === 'partial') read();
      await setImmediate();
      assert.ifError(failure);
      assert.equal(result, undefined);
      input.write(bytes.subarray(cut));
      if (demand === 'complete') read();
      const observe = async () => {
        await until(() => result || failure, 'same-row root notice');
        assert.ifError(failure);
        assert.deepEqual(Object.keys(result), ['knot', 'alias']);
        assert(Array.isArray(result.knot));
        assert.equal(result.knot.length, 1);
        assert(Object.hasOwn(result.knot, 0));
        assert.equal(result.knot[0], result.knot);
        assert.equal(result.alias, result.knot);
      };
      if (demand !== 'eof') await observe();
      input.end();
      await finished(input);
      if (demand === 'eof') {
        read();
        await observe();
      }
      schedules.push({ cut, demand });
    }
  }
  return { rows: [bytes.toString()], schedules };
}

const self = await checkSelfRow();
const rings = await checkCyclicRows(runtime);
const branches = await checkBranchingRows(runtime);
const petals = await checkMulticycleRows(runtime, ['left', 'right']);
const profiles = [
  ['self-row', self, ['0'], 160],
  ['ring', rings[0], ['1', '0'], 8],
  ['root-side', branches[0], ['1', '2', '0'], 30],
  ['closed-petals', petals[0], ['1', '2', '0'], 30],
  ['off-root-side', petals[1], ['2', '1', '3', '0'], 144],
];
const report = profiles.map(([author, profile, ids, schedules]) => {
  assert.deepEqual(profile.rows.map(row => row.slice(0, row.indexOf(':'))), ids);
  assert.equal(profile.schedules.length, schedules);
  return { author, rows: profile.rows, schedules };
});
console.log(JSON.stringify(report, null, 2));

// The registered ring and petal modules have no exact config for these two
// shapes. Specialize copies of their primary configs and reuse registered
// faults against the same shapes as the replay.
function checkShape(module, setting, faultNames, witness) {
  const file = module + '.tla';
  const source = new URL('../../tree/l4/flight-wire/' + file, import.meta.url);
  const spec = readFileSync(source, 'utf8');
  const baseConfig = readFileSync(new URL(module + '.cfg', source), 'utf8');
  assert.equal(baseConfig.split(setting[0]).length, 2);
  const config = baseConfig.replace(...setting);
  const dir = mkdtempSync(join(tmpdir(), 'flight-cyclic-row-'));
  const tla = join(dir, file);

  function run(label, model, property) {
    writeFileSync(tla, model);
    const checks = property ? config.replace(/^INVARIANTS .*$/m, 'INVARIANT ' + property) : config;
    writeFileSync(join(dir, module + '.cfg'), checks);
    const result = spawnSync(checker, ['-workers', '1', tla], { encoding: 'utf8', timeout: 30_000 });
    assert.ifError(result.error);
    const log = (result.stdout ?? '') + (result.stderr ?? '');
    assert.equal(result.status, property ? 12 : 0, log);
    if (property) {
      assert(log.includes('Invariant ' + property + ' is violated'), log);
      console.log(label + ': ' + property + ' violation');
    } else {
      assert.match(log, /Model checking completed\. No error has been found/);
      console.log(label + ': ' + log.match(/\d+ distinct states found, 0 states left on queue/)[0]);
    }
  }

  try {
    run(module + ' ' + setting[1], spec);
    for (const name of faultNames) {
      const fault = faults.find(fault => fault.name === name);
      assert.equal(fault.file, file);
      assert.equal(spec.split(fault.find).length, 2);
      run(name, spec.replace(fault.find, () => fault.replace), fault.property);
    }
    if (witness) {
      const model = spec.replace(/^=+$/m, 'CompleteAtFirstNotice == ' + witness + '\n$&');
      run('off-root debt at notice', model, 'CompleteAtFirstNotice');
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

checkShape('FlightWireCycle', ['Size = 2', 'Size = 1'], [
  'cycle-selects-blocked-own-slot', 'cycle-alt-requires-every-target-complete',
]);
checkShape('FlightWireMultiCycle', ['SideOwner = 0', 'SideOwner = 2'], [
  'multicycle-installs-returning-wait', 'multicycle-fills-from-wrong-shell',
  'multicycle-drops-deferred-listener', 'multicycle-skips-count-payment',
], 's.noticed => Missing(s) = {}');
