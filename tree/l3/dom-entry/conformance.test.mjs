import {execFileSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';

const flight = existsSync(new URL('../../../.react/flight.sha', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const [script, count] of [['entry', source === 'main' ? 14 : 7], ['forms', 6], ['postback', 8]]) {
      const needsFlight = source === 'main' && script === 'postback';
      test.skipIf(needsFlight && !flight)(`DOM ${script} ${source} ${mode}`, () => {
        const path = fileURLToPath(new URL('./' + script + '.mjs', import.meta.url));
        const traces = JSON.parse(execFileSync(process.execPath, [path, source, mode],
          {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
        expect(traces).toHaveLength(count);
      }, 35000);
    }
  }
}
