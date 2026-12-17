import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main','release']) {
  test.each(['development','production'])('child paths ' + source + ' %s', mode => {
    const traces = JSON.parse(execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000,
    }));
    expect(traces.map(t => t.length)).toEqual([14,14,14,14]);
  }, 20000);
}
