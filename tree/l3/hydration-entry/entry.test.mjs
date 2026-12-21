import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`hydration calls and reflection ${source} %s`, mode => {
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, reflection, rejected} = JSON.parse(output);
    expect(traces).toHaveLength(28);
    const key = ({method, target, priority}) => [method, target, priority].join('/');
    expect(new Set(traces.map(trace => key(trace[0].state))).size).toBe(28);
    for (const trace of traces) {
      expect(trace.map(row => row.state.phase)).toEqual(['ready', 'returned', 'microtask', 'drained']);
      expect(new Set(trace.map(row => key(row.state))).size).toBe(1);
    }
    expect(reflection).toHaveLength(7);
    expect(reflection.every(row => row.state.main === (source === 'main'))).toBe(true);
    expect(rejected).toBe(9);
  });
}
