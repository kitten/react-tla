import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkModule } from '../checker.mjs';

requireFlightRunner(import.meta.url);

const report = resolve(process.argv[2] ?? '.react/flight-r3/replay');
mkdirSync(report, { recursive: true });
const base = 'tree/l4/flight-wire';
const scratch = mkdtempSync(join(tmpdir(), 'flight-wire-'));
const seq = xs => '<<' + xs.join(', ') + '>>';
const modes = ['development', 'production'];
const targets = ['pin', 'release'];
const flag = b => b ? 'TRUE' : 'FALSE';

try {
  for (const file of ['FlightWireContract', 'FlightServerContract', 'FlightClientContract']) {
    copyFileSync(join(base, file + '.tla'), join(scratch, file + '.tla'));
  }
  copyFileSync(join(base, 'TraceFlightWire.trace.cfg'), join(scratch, 'TraceFlightWire.cfg'));
  const common = new Map();
  let values;
  let witness;
  const errorByMode = new Map();
  function replay(name, words, reject = false) {
    const literal = a => JSON.stringify(a === '$🍐' ? '$pear' : a);
    const view = ({ root, label, branches, closed }) =>
      `View(${literal(root)}, ${literal(label)}, ${seq(branches.map(({ kind, value }) =>
        `Result(${literal(kind)}, ${literal(value)})`))}, ${flag(closed)})`;
    const step = (kind, slot, seen, v) =>
      `Step(${literal(kind)}, ${slot}, ${flag(seen)}, ${seen ? view(v) : 'FALSE'})`;
    const render = ({ name, steps }) => {
      const live = name.startsWith('live-');
      const hidden = (kind, slot) => step(kind, slot, false);
      const published = new Set(live ? [] : [0, 1, 2]);
      const word = [hidden('reserve', 1), hidden('reserve', 2),
        ...[...published].map(i => hidden('publish', i))];
      for (const s of steps) {
        if (s.kind === 'fragment' && !published.has(s.slot)) {
          published.add(s.slot);
          word.push(hidden('publish', s.slot));
        }
        word.push(step(s.kind, s.slot, true, s));
      }
      return seq(word);
    };
    const source = readFileSync(join(base, 'TraceFlightWire.tla'), 'utf8')
      .replace('CONSTANTS Width, Tokens, Escapes, Budget, InputTokens, Words', 'CONSTANTS Width, Budget')
      .replace(/^VARIABLES .+$/m, vars => [
        vars, 'Tokens == {' + values.map(literal).join(', ') + '}',
        'Escapes == {' + values.filter(v => v.startsWith('$')).map(literal).join(', ') + '}',
        'InputTokens == ' + seq(values.map(literal)),
      ].join('\n'))
      .replace('\nInit ==', '\nWords == {' + words.map(render).join(',\n') + '}\nInit ==');
    writeFileSync(join(scratch, 'TraceFlightWire.tla'), source);
    writeFileSync(join(report, name + '.tla.txt'), source);
    const { status, output } = checkModule('TraceFlightWire.tla', 'TraceFlightWire.cfg', scratch);
    writeFileSync(join(report, name + '.log'), output);
    if (reject) {
      assert.notEqual(status, 0, output);
      assert.match(output, /Invariant Replay is violated/);
    } else {
      assert.equal(status, 0, output);
      assert.match(output, /No error has been found/);
    }
    console.log(`PASS ${name}`);
  }
  for (const target of targets) {
    for (const mode of modes) for (const order of ['forward', 'reverse']) {
      const name = target + '-' + mode + (order === 'forward' ? '' : '-reverse');
      const run = spawnSync(process.execPath, ['harness/flight-wire.mjs', target, order], {
        encoding: 'utf8', env: { ...process.env, NODE_ENV: mode }, timeout: 20_000,
      });
      writeFileSync(join(report, name + '.json'), run.stdout ?? '');
      writeFileSync(join(report, name + '.err'), run.stderr ?? '');
      if (run.error) throw run.error;
      assert.equal(run.status, 0, run.stderr);
      const { authored, observations, scope, ordered, producer, cycles, branchingCycles, multicycles, deferredPath, deferredCut } = JSON.parse(run.stdout);
      assert.deepEqual(ordered.schedules.map(({ blocked, split, beforeTarget, reads, alias, doneBeforeTransportEnd }) =>
        [blocked, split, beforeTarget, reads, alias, doneBeforeTransportEnd]),
      [[false, false], [false, true], [true, false], [true, true]].map(([blocked, split]) =>
        [blocked, split, blocked ? [] : [0, 1, 2], [0, 1, 2], true, true]));
      console.log(`PASS ${name} ordered object-stream prefix and close under both row orders and fragmentations`);
      assert.deepEqual(producer.runs.map(({ first, aliases }) => [first, aliases]),
        ['left', 'right'].map(first => [first, [[true, true, true, false], [true, true, true, false],
          [true, true, true, false], [false, false, false, true]]]));
      assert.deepEqual(producer.repeatedItems.map(({ anchored, alias }) => [anchored, alias]),
        [[false, false], [true, true]]);
      assert.equal(producer.reservation.blockedBeforeRetry, true);
      assert.equal(producer.reservation.completedBeforeTransportEnd, true);
      assert.equal(producer.reservation.aliases, true);
      assert.equal(producer.selfCycle.backpatched, true);
      assert.equal(producer.longText.length, Buffer.byteLength('$🍐\n"'.repeat(300)));
      console.log(`PASS ${name} paired producer placement, anchored/unanchored item controls, nested reservation and self-cycle smoke test`);
      assert.deepEqual(cycles.map(({ maps, schedules }) => [maps, schedules.length]),
        [[1, 8], [2, 30], [3, 144]]);
      console.log(`PASS ${name} cyclic Map/record rings across 182 logical-row and demand schedules`);
      assert.deepEqual(branchingCycles.map(({ maps, schedules }) => [maps, schedules.length]),
        [[1, 30], [2, 144]]);
      for (const { maps, side, producerOrder, schedules } of branchingCycles) {
        assert(producerOrder.indexOf(side) < producerOrder.indexOf('0'));
        const late = schedules.filter(({ order, demand }) =>
          order.at(-1) === side && demand < order.length);
        assert.equal(late.length, maps === 1 ? 6 : 24);
      }
      console.log(`PASS ${name} root-branched cycles across 174 schedules, 30 with demand before late side row`);
      assert.deepEqual(multicycles.map(({ offRoot, schedules }) => [offRoot, schedules.length]),
        [[false, 30], [true, 144]]);
      console.log(`PASS ${name} two-cycle SCC across 174 schedules, including the off-root early-observation control`);
      assert.equal(deferredPath.schedules.length, 24);
      console.log(`PASS ${name} deferred Map path across 24 producer-row schedules`);
      assert.equal(deferredCut.schedules.length, 24);
      assert.equal(deferredCut.originalAlias, false);
      assert.equal(deferredCut.schedules.filter(s => s.entryAlias).length, 8);
      console.log(`PASS ${name} eligible deferred cut: completed Map alias and null outcomes on identical producer bytes`);
      const losses = { binary: scope.binary, recordAlias: scope.recordAlias,
        undefinedField: scope.undefinedField, constructors: scope.constructors, elements: scope.elements };
      witness ??= losses;
      assert.deepEqual(losses, witness);
      console.log(`PASS ${name} graph/stream controls and binary and record alias witnesses`);
      // Development stacks can differ between builds. Compare public results
      // in both modes and the complete colliding bytes in production.
      const messages = scope.errorValues.map(({ wireBase64, ...value }) =>
        mode === 'production' ? { wireBase64, ...value } : value);
      const errors = { messages, details: scope.errorDetails, empty: scope.emptyError, stack: scope.stackFilter };
      if (errorByMode.has(mode)) assert.deepEqual(errors, errorByMode.get(mode));
      else errorByMode.set(mode, errors);
      console.log(`PASS ${name} Q54 Error-as-data observations`);
      values ??= authored;
      assert.deepEqual(authored, values);
      const words = observations.map(({ name, steps, finalHTML, commitHistory }) => ({
        name, steps: steps.map(({ stages, ...s }) => s), finalHTML, commitHistory,
      }));
      if (common.has(order)) assert.deepEqual(words, common.get(order));
      else common.set(order, words);
      if (order === 'reverse') {
        const forward = common.get('forward')[0];
        assert.equal(words[0].finalHTML, forward.finalHTML);
        assert.notDeepEqual(words[0].steps, forward.steps);
        assert.equal(forward.commitHistory, '1,2');
        assert.equal(words[0].commitHistory, '2,1');
      }
      replay(name, words);
    }
  }
  const live = common.get('forward')[0];
  const steps = structuredClone(live.steps);
  const prefix = steps.find(s => s.slot === 1 && s.kind === 'fragment');
  prefix.branches[0] = { kind: 'fulfilled', value: values[1] };
  replay('reject-early-prefix-result', [{ ...live, steps }], true);
  replay('reject-missing-end', [{ ...live, steps: live.steps.slice(0, -1) }], true);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
