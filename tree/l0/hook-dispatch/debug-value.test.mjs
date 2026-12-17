import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test} from 'vitest';

const script = fileURLToPath(new URL('./debug-value.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`useDebugValue ${source} %s without inspection`, mode => {
    execFileSync(process.execPath, [script, source, mode]);
  });
}
