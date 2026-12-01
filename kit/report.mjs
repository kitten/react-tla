import { parseArgs } from 'node:util';
import { readFile } from 'node:fs/promises';
import { run } from './run.mjs';

export async function report(args) {
  const { values } = parseArgs({
    args,
    options: {
      source: { type: 'string', default: 'both' },
      mode: { type: 'string', default: 'development' },
      host: { type: 'string', default: 'mutation' },
    },
  });
  const sources = values.source === 'both' ? ['main', 'release'] : [values.source];
  const modes = values.mode === 'both' ? ['development', 'production'] : [values.mode];
  const hostModes = values.host === 'both' ? ['mutation', 'persistence'] : [values.host];
  if (sources.some((source) => !['main', 'release'].includes(source)) ||
      modes.some((mode) => !['development', 'production'].includes(mode)) ||
      hostModes.some((host) => !['mutation', 'persistence'].includes(host))) {
    throw new Error('Use --source main|release|both, --mode development|production|both, --host mutation|persistence|both');
  }
  const pin = (await readFile(new URL('../react.sha', import.meta.url), 'utf8')).trim();
  const checks = [];
  for (const source of sources) {
    for (const mode of modes) {
      for (const hostMode of hostModes) {
        const variant = { source, mode, hostMode };
        const check = {
          id: `empty-root/${source}/${mode}/${hostMode}`,
          sourceTag: 'DERIVED',
          level: 'MUST',
          ...variant,
          ...(source === 'main' ? { sha: pin, patches: ['0001-enable-scheduling-profiler.patch'] } : {}),
        };
        try {
          checks.push({ ...check, status: 'PASS', ...await run(variant) });
        } catch (error) {
          checks.push({ ...check, status: 'FAIL', finding: error.message });
        }
      }
    }
  }
  return { checks };
}
