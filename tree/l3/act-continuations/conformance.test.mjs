import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';

const path = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main','release']) {
  for (const mode of ['development','production']) {
    for (const scope of mode === 'development' ? ['normal','late'] : ['normal']) {
      test(['act continuations', source, mode, scope].join(' '), () => {
        const traces = JSON.parse(execFileSync(process.execPath, [path, source, mode, scope],
          {env: {...process.env, NODE_ENV: mode}, timeout: 30000}));
        expect(traces).toHaveLength(scope === 'late' || mode === 'production' ? 1 : 6);
      }, 35000);
    }
  }
}
