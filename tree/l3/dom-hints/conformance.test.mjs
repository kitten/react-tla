import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {test, expect} from 'vitest';

const script = fileURLToPath(new URL('./conformance.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`DOM resource hints ${source} %s`, mode => {
    const {traces} = JSON.parse(execFileSync(process.execPath, [script, source, mode],
      {env: {...process.env, NODE_ENV: mode}}));
    expect(traces).toHaveLength(48);
    const calls = traces.flatMap(trace => trace.slice(1).map(({state}) => JSON.stringify(state.call)));
    expect(new Set(calls).size).toBe(52);
  }, 30000);
}
