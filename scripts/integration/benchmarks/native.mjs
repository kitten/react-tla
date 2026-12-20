import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { checkerCommand } from '../../../src/checker/checker.mjs';

const { executable } = checkerCommand('Model.tla', 'Model.cfg', 1, [], '');
export const hasNative = executable !== process.execPath;

export function nativeCheck(input) {
  if (!hasNative) throw Error('Native everystate is unavailable');
  const dir = mkdtempSync(join(tmpdir(), 'react-tla-parity-'));
  try {
    for (const [name, text] of Object.entries(input.modules))
      writeFileSync(join(dir, name + '.tla'), text);
    writeFileSync(join(dir, 'Model.cfg'), input.config);
    const args = ['-json', '-workers', '1', '-config', 'Model.cfg'];
    if (input.graph) args.push('-dump', 'projected:' + input.graph, 'projection');
    const native = spawnSync(executable, [...args, input.root + '.tla'], {
      cwd: dir,
      encoding: 'utf8',
      maxBuffer: 16 * 1024 * 1024,
    });
    if (native.error) throw native.error;
    if (!native.stdout) throw Error(native.stderr || 'Missing native result');
    const data = JSON.parse(native.stdout);
    const path = join(dir, 'projection.json');
    const graph = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined;
    const columns = Object.keys(data.trace?.[0]?.state ?? {});
    const result = { ...data, exit: native.status };
    if (data.trace)
      result.trace = data.trace.map(({ action, state }) => ({
        action: action === null ? null : { name: action },
        state: columns.map(key => state[key]),
      }));
    if (data.loopAction) result.loopAction = { name: data.loopAction };
    return { result, graph, model: { vars: columns.map(name => ({ name })) } };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
