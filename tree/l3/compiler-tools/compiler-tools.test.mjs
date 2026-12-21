import {compileText, resolveLens} from './responses.mjs';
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

test('the resolved lens must log compiled code during the request', async () => {
  const message = 'import {c} from "react/compiler-runtime";';
  for (const count of [0, 1, 2]) {
    let notify;
    const rpc = {
      onNotification(name, listener) {
        expect(name).toBe('window/logMessage');
        notify = listener;
        return {dispose() { notify = undefined; }};
      },
      async sendRequest(name, lens) {
        expect(name).toBe('codeLens/resolve');
        notify({message: 'Resolving codelens'});
        for (let i = 0; i < count; i++) notify({message});
        return lens;
      },
    };
    const result = resolveLens(rpc, {command: {command: 'todo'}});
    if (count === 1) expect(await result).toBe(message);
    else await expect(result).rejects.toThrow();
    expect(notify).toBeUndefined();
  }
});
