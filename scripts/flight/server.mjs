import { requireFlightRunner } from './worker.mjs';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkModule } from '../checker.mjs';

requireFlightRunner(import.meta.url);

const report = resolve(process.argv[2] ?? '.react/flight-r1');
mkdirSync(report, { recursive: true });
const model = resolve('tree/l4/flight-server');
const scratch = mkdtempSync(join(tmpdir(), 'flight-server-'));
const expectedNames = ['plain-late-pipe', 'retry-same-slot', 'out-of-order-settle', 'abort-pending'];
const words = (observations) => '<<' + observations.map(word =>
  '<<' + word.map(({ kind, slot, value }) =>
    `Event(${JSON.stringify(kind)}, ${slot}, ${JSON.stringify(value)})`).join(', ') + '>>').join(',\n  ') + '>>';

function replay(name, observed, { grey = false, reject = false } = {}) {
  const module = readFileSync(join(model, 'TraceFlightServer.tla'), 'utf8');
  const instance = module.replace(/^====$/m,
    `Observations == ${words(observed)}\nInternal == ${grey ? 'TRUE' : 'FALSE'}\n====`);
  writeFileSync(join(scratch, 'TraceFlightServer.tla'), instance);
  copyFileSync(join(model, 'TraceFlightServer.trace.cfg'), join(scratch, 'TraceFlightServer.cfg'));
  const { status, output } = checkModule('TraceFlightServer.tla', 'TraceFlightServer.cfg', scratch);
  writeFileSync(join(report, name + '.tla.txt'), instance);
  writeFileSync(join(report, name + '.log'), output);
  if (reject) {
    assert.notEqual(status, 0, output);
    assert.match(output, /Invariant Replay is violated/);
  } else {
    assert.equal(status, 0, output);
    assert.match(output, /No error has been found/);
  }
  console.log(`PASS ${name} (${observed.length} fixtures)`);
}

try {
  for (const file of ['FlightServer.tla', 'FlightServerContract.tla']) {
    copyFileSync(join(model, file), join(scratch, file));
  }
  const baseline = new Map();
  let plainWork;
  for (const target of ['release', 'pin']) {
    for (const mode of ['development', 'production']) {
      const name = `${target}-${mode}`;
      const result = spawnSync(process.execPath, ['--conditions=react-server', 'harness/flight-server.mjs', target], {
        env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8', timeout: 10_000,
      });
      if (result.error) throw result.error;
      writeFileSync(join(report, name + '.ndjson'), result.stdout);
      writeFileSync(join(report, name + '.err'), result.stderr);
      assert.equal(result.status, 0, result.stderr);
      const cases = result.stdout.trim().split('\n').map(line => JSON.parse(line));
      assert.deepEqual(cases.map(fixture => fixture.name), expectedNames);
      for (const fixture of cases) {
        if (!baseline.has(fixture.name)) baseline.set(fixture.name, fixture.word);
        assert.deepEqual(fixture.word, baseline.get(fixture.name));
      }
      replay(name + '-public', cases.map(fixture => fixture.word));
      if (target === 'pin') {
        replay(name + '-work', cases.map(fixture => fixture.work), { grey: true });
        plainWork = cases[0].work;
      }
    }
  }
  replay('reject-truncated', [baseline.get('plain-late-pipe').slice(0, -1)], { reject: true });
  const unregisteredValue = plainWork.map(event =>
    ['value', 'emit'].includes(event.kind) ? { ...event, value: '' } : event);
  replay('reject-unregistered-work-value', [unregisteredValue], { grey: true, reject: true });
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
