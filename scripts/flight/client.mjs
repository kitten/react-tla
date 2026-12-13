import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkModule } from '../checker.mjs';

requireFlightRunner(import.meta.url);

const report = resolve(process.argv[2] ?? '.react/flight-r2/replay');
mkdirSync(report, { recursive: true });
const model = resolve('tree/l4/flight-client');
const scratch = mkdtempSync(join(tmpdir(), 'flight-client-'));
const names = ['binary-eager-escape', 'string-lazy-escape', 'binary-eager-child',
  'string-lazy-child', 'string-rejected-child', 'binary-missing-pending-child', 'string-missing-late-child'];
const publicWord = word => word.filter(s => !['prefix', 'continue'].includes(s.kind))
  .map(({ stages, ...s }) => ['last', 'string'].includes(s.kind) ? { ...s, kind: 'row' } : s);
const literal = s => JSON.stringify(s === '$🍐' ? 'ESCAPED' : s);
const seq = items => '<<' + items.join(', ') + '>>';
function encode({ kind, slot, row, results, stages = [] }) {
  const event = row ? `Deliver(Row(${literal(row.kind)}, ${row.slot}, ${literal(row.value)}, ${row.ref}))`
    : kind === 'read' ? `Read(${slot})` : kind === 'end' ? 'End' : 'Event("fragment", Empty, 0)';
  return `Step(${literal(kind)}, ${event}, ${seq(results.map(r =>
    `Result(${literal(r.kind)}, ${literal(r.value)}, ${r.ref})`))}, ${seq(stages.map(literal))})`;
}

function replay(name, fixtures, grey = false, reject = false) {
  const instance = readFileSync(join(model, 'TraceFlightClient.tla'), 'utf8')
    .replace(/^CONSTANTS Words, Grey\n/m, '')
    .replace(/^Fixture\(initialStages, steps\).*$/m, definition => definition + '\n'
      + `Words == ${seq(fixtures.map(({ initialStages = [], word }) =>
        `Fixture(${seq(initialStages.map(literal))}, ${seq(word.map(encode))})`))}\nGrey == ${grey ? 'TRUE' : 'FALSE'}`);
  writeFileSync(join(scratch, 'TraceFlightClient.tla'), instance);
  writeFileSync(join(report, name + '.tla.txt'), instance);
  const { status, output } = checkModule('TraceFlightClient.tla', 'TraceFlightClient.cfg', scratch);
  writeFileSync(join(report, name + '.log'), output);
  if (reject) {
    assert.notEqual(status, 0, output);
    assert.match(output, /Invariant Replay is violated/);
  } else {
    assert.equal(status, 0, output);
    assert.match(output, /No error has been found/);
  }
  console.log(`PASS ${name} (${fixtures.length} fixtures)`);
}

try {
  for (const file of ['FlightClient.tla', 'FlightClientContract.tla']) {
    copyFileSync(join(model, file), join(scratch, file));
  }
  copyFileSync(join(model, 'TraceFlightClient.trace.cfg'), join(scratch, 'TraceFlightClient.cfg'));
  let baseline;
  let pinned;
  for (const target of ['release', 'pin']) {
    for (const mode of ['development', 'production']) {
      const name = `${target}-${mode}`;
      const run = spawnSync(process.execPath, ['--conditions=react-server', 'harness/flight-client.mjs', target], {
        env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8', timeout: 10_000,
      });
      writeFileSync(join(report, name + '.ndjson'), run.stdout ?? '');
      writeFileSync(join(report, name + '.err'), run.stderr ?? '');
      if (run.error) throw run.error;
      assert.equal(run.status, 0, run.stderr);
      const fixtures = run.stdout.trim().split('\n').map(line => JSON.parse(line));
      assert.deepEqual(fixtures.map(f => f.name), names);
      const words = fixtures.map(f => publicWord(f.word));
      baseline ??= words;
      assert.deepEqual(words, baseline);
      replay(name + '-public', words.map(word => ({ word })));
      if (target === 'pin') {
        pinned = fixtures;
        replay(name + '-work', pinned, true);
      }
    }
  }
  replay('reject-missing-end', [{ word: baseline[0].slice(0, -1) }], false, true);
  const eager = pinned.find(f => f.name === 'binary-eager-escape');
  const premature = eager.word.map((step, i) => i === 1 ? { ...step, results: eager.word.at(-1).results } : step);
  replay('reject-premature-result', [{ ...eager, word: premature }], true, true);
  const lazy = pinned.find(f => f.name === 'string-lazy-escape');
  assert.equal(lazy.word[0].kind, 'string');
  assert.equal(lazy.word[0].stages[0], 'resolved_model');
  assert.equal(lazy.word[0].results[0].kind, 'waiting');
  const earlyStage = [{ ...lazy.word[0], stages: ['fulfilled', lazy.word[0].stages[1]] }, ...lazy.word.slice(1)];
  replay('reject-premature-stage', [{ ...lazy, word: earlyStage }], true, true);
  const lazyPublic = publicWord(lazy.word);
  replay('reject-row-labeled-read', [{ word: [{ ...lazyPublic[0], kind: 'read' }, ...lazyPublic.slice(1)] }], false, true);
  const prefixRow = eager.word.find(step => step.kind === 'prefix').row;
  const rowAsContinuation = eager.word.map(step => step.kind === 'continue' ? { ...step, row: prefixRow } : step);
  replay('reject-row-labeled-continuation', [{ ...eager, word: rowAsContinuation }], true, true);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
