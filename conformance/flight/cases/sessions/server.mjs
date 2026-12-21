import assert from 'node:assert/strict';
import { tlaTraceValue } from '../../../../kit/host-replay.mjs';
import { captureReplay, checkReplayLog } from '../../../../src/checker/check-report.mjs';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkModule } from '../../../../src/checker/checker.mjs';

const report = resolve(process.argv[2] ?? '.react/flight-r1');
mkdirSync(report, { recursive: true });
const model = resolve('tree/l4/flight-server');
const scratch = mkdtempSync(join(tmpdir(), 'flight-server-'));
const expectedNames = ['plain-late-pipe', 'retry-same-slot', 'out-of-order-settle', 'abort-pending'];
const words = (observations) => '<<' + observations.map(word =>
  '<<' + word.map(({ kind, slot, value }) =>
    `Event(${tlaTraceValue(kind)}, ${slot}, ${tlaTraceValue(value)})`).join(', ') + '>>').join(',\n  ') + '>>';

function replay(name, observed, { grey = false, reject = false } = {}) {
  const module = readFileSync(join(model, 'TraceFlightServer.tla'), 'utf8');
  const instance = module.replace(/^====$/m, () =>
    `Observations == ${words(observed)}\nInternal == ${grey ? 'TRUE' : 'FALSE'}\n====`);
  writeFileSync(join(scratch, 'TraceFlightServer.tla'), instance);
  copyFileSync(join(model, 'TraceFlightServer.trace.cfg'), join(scratch, 'TraceFlightServer.cfg'));
  const result = checkModule('TraceFlightServer.tla', 'TraceFlightServer.cfg', scratch);
  writeFileSync(join(report, name + '.tla.txt'), instance);
  checkReplayLog(report, name, result, reject, observed.map(word => word.length));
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
      const cases =
        captureReplay(report, name, ['--conditions=react-server', 'harness/flight/flight-server.mjs', target], {
          mode, timeout: 10_000, format: 'ndjson', saveOnError: false,
        });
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
