import {compileText} from './responses.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`CompilerTools ${source} %s`, mode => {
    requireReplayBuild('compiler');
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, rejected} = JSON.parse(output);
    expect(traces).toHaveLength(3);
    expect(rejected).toBe(3);
  }, 30000);
}

test('a renderable MCP payload cannot turn a tool error into a successful compile', () => {
  const output = {type: 'text', text: 'export default function App() { return <span>7</span>; }'};
  const good = {content: [output]};
  expect(compileText(good, false)).toBe(output.text);
  expect(() => compileText({...good, isError: true}, false)).toThrow();
  expect(() => compileText(good, true)).toThrow();
  expect(() => compileText({content: [output, output]}, false)).toThrow();
});
