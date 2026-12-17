import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])('client wrappers ' + source + ' %s', mode => {
    const {renders, loads} = JSON.parse(execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000,
    }));
    expect(renders).toHaveLength(5);
    expect(loads.map(run => run.length)).toEqual([5, 5]);
  }, 20000);
}
