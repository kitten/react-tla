import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test(`Private entries ${source} ${mode}`, () => {
      const path = fileURLToPath(new URL('./observe.mjs', import.meta.url));
      const traces = JSON.parse(execFileSync(process.execPath, [path, source, mode],
        {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
      expect(traces).toHaveLength(source === 'main' ? 14 : 2);
    }, 35000);
  }
}
