import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { withScratch } from '../../../kit/host-replay.mjs';
import { checkConformance, writeTrace } from '../../checker/check-report.mjs';
import { everystatePackage } from '../../checker/specs.mjs';

const binary = join(everystatePackage, 'native', process.platform + '-' + process.arch,
  process.platform === 'win32' ? 'everystate.exe' : 'everystate');

export function assertPinnedReactHead() {
  const cwd = new URL('../../../.react/source/', import.meta.url);
  const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd, encoding: 'utf8' }).trim();
  assert.equal(head, pin, 'React source HEAD differs from react.sha');
}

// Each cell is an independent run. Never join the last state of one
// observation to the first state of another by an invented transition.
export function checkObservations(model, traces, { hidden = 0, configure, rejects = [], libraries = [] } = {}) {
  const path = fileURLToPath(new URL('../../../tree/' + model, import.meta.url));
  withScratch('residuals-', scratch => {
    const file = join(scratch, 'trace.jsonl');
    const args = ['-trace', file, '-hidden', String(hidden)];
    if (libraries.length) args.push('-DTLA-Library=' + libraries.join(delimiter));
    if (configure) {
      const config = join(scratch, 'observed.cfg');
      writeFileSync(config, configure(readFileSync(path + '.cfg', 'utf8')));
      args.push('-config', config);
    }
    function check(trace, expected) {
      assert(Array.isArray(trace) && trace.length, model + ': empty observation trace');
      // Everystate ignores rows without either key. Inspect the actual JSON
      // projection, where e.g. {state: {step: undefined}} becomes {state: {}}.
      const rows = JSON.parse(JSON.stringify(trace));
      for (const [index, row] of rows.entries()) {
        const state = row?.state;
        assert((typeof row?.action === 'string' && row.action.length) ||
          (state && typeof state === 'object' && !Array.isArray(state) && Object.keys(state).length),
        model + ': empty observation at index ' + index);
      }
      writeTrace(file, rows);
      checkConformance(binary, [...args, path + '.tla'], {timeout: 5000}, expected, {trace});
    }
    let checked = 0;
    for (const trace of traces) {
      check(trace, 0);
      checked++;
    }
    assert(checked, model + ': no positive observations');
    for (const trace of rejects) check(trace, 20);
  });
}
