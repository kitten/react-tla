import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync, writeFileSync } from 'node:fs';
import { withScratch } from '../../kit/host-replay.mjs';
import { checkConformance, writeTrace } from '../check-report.mjs';
import { everystatePackage } from '../specs.mjs';

const binary = join(everystatePackage, 'native', process.platform + '-' + process.arch,
  process.platform === 'win32' ? 'everystate.exe' : 'everystate');

// Each cell is an independent run. Never join the last state of one
// observation to the first state of another by an invented transition.
export function checkObservations(model, traces, { hidden = 0, configure, rejects = [] } = {}) {
  const path = fileURLToPath(new URL('../../tree/' + model, import.meta.url));
  withScratch('residuals-', scratch => {
    const file = join(scratch, 'trace.jsonl');
    const args = ['-trace', file, '-hidden', String(hidden)];
    if (configure) {
      const config = join(scratch, 'observed.cfg');
      writeFileSync(config, configure(readFileSync(path + '.cfg', 'utf8')));
      args.push('-config', config);
    }
    function check(trace, expected) {
      writeTrace(file, trace);
      checkConformance(binary, [...args, path + '.tla'], {timeout: 5000}, expected, {trace});
    }
    for (const trace of traces) check(trace, 0);
    for (const trace of rejects) check(trace, 20);
  });
}
