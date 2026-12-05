import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkModule } from './checker.mjs';

const report = resolve(process.argv[2] ?? '.react/flight-r2/replay');
mkdirSync(report, { recursive: true });
const model = resolve('tree/l4/flight-client');
const scratch = mkdtempSync(join(tmpdir(), 'flight-client-'));
const names = ['binary-eager-escape', 'string-lazy-escape', 'binary-eager-child',
  'string-lazy-child', 'string-rejected-child', 'binary-missing-pending-child', 'string-missing-late-child'];
const publicWord = word => word.filter(s => !['prefix', 'continue'].includes(s.kind))
  .map(s => ['last', 'string'].includes(s.kind) ? { ...s, kind: 'row' } : s);
const literal = s => JSON.stringify(s === '$🍐' ? 'ESCAPED' : s);
const seq = items => '<<' + items.join(', ') + '>>';
function encode({ kind, slot, row, results }) {
  const event = row ? `Deliver(Row(${literal(row.kind)}, ${row.slot}, ${literal(row.value)}, ${row.ref}))`
    : kind === 'read' ? `Read(${slot})` : kind === 'end' ? 'End' : 'Event("fragment", Empty, 0)';
  return `Step(${literal(kind)}, ${event}, ${seq(results.map(r =>
    `Result(${literal(r.kind)}, ${literal(r.value)}, ${r.ref})`))})`;
}

function replay(name, words, grey = false, reject = false) {
  const instance = readFileSync(join(model, 'TraceFlightClient.tla'), 'utf8')
    .replace(/^CONSTANTS Words, Grey\n/m, '')
    .replace(/^Step\(kind, e, results\).*$/m, definition => definition + '\n'
      + `Words == ${seq(words.map(word => seq(word.map(encode))))}\nGrey == ${grey ? 'TRUE' : 'FALSE'}`);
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
  console.log(`PASS ${name} (${words.length} fixtures)`);
}

try {
  for (const file of ['FlightClient.tla', 'FlightClientContract.tla']) {
    copyFileSync(join(model, file), join(scratch, file));
  }
  copyFileSync(join(model, 'TraceFlightClient.trace.cfg'), join(scratch, 'TraceFlightClient.cfg'));
  let baseline;
  let greyWord;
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
      replay(name + '-public', words);
      if (target === 'pin') {
        greyWord = fixtures.map(f => f.word);
        replay(name + '-work', greyWord, true);
      }
    }
  }
  replay('reject-missing-end', [baseline[0].slice(0, -1)], false, true);
  const premature = greyWord[0].map((step, i) => i === 1 ? { ...step, results: greyWord[0].at(-1).results } : step);
  replay('reject-premature-result', [premature], true, true);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
