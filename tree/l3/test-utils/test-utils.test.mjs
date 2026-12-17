import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`TestUtils ${source} %s`, mode => {
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, rejected} = JSON.parse(output);
    expect(traces).toHaveLength(5);
    expect(rejected).toBe(5);
  }, 30000);
}
