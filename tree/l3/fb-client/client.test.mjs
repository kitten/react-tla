import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`FB client and DOM controls ${source} %s`, mode => {
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, rejected, flushes} = JSON.parse(output);
    expect(traces).toHaveLength(source === 'main' ? 3 : 1);
    expect(rejected).toBe(3 * traces.length);
    const expected = [{fork: 'npm', cases: 16, controls: 3}];
    if (source === 'main') {
      expected.push({fork: 'classic', cases: 256, controls: 6}, {fork: 'modern', cases: 256, controls: 6});
    }
    expect(flushes).toEqual(expected);
  }, 30000);
}
