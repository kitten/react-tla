import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])('reconciler priority scopes ' + source + ' %s', mode => {
    const traces = JSON.parse(execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000,
    }));
    expect(traces.map(run => run.length)).toEqual([6, 6, 6, 6, 6, 6]);
  }, 20000);
}
