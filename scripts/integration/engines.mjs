vi.mock('everystate', async original => ({ ...(await original()) }));
// Mirror every structured run with the matching native engine, where shipped.
import { afterAll, beforeAll, vi } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { deepStrictEqual } from 'node:assert/strict';
import * as engine from 'everystate';
import { checkerCommand } from '../checker.mjs';

const command = checkerCommand('Model.tla', 'Model.cfg', 1, [], '');
let spy;
let count = 0;
beforeAll(() => {
  if (command.executable === process.execPath) return;
  const check = engine.check;
  spy = vi.spyOn(engine, 'check').mockImplementation(input => {
    const wasm = check(input);
    const dir = mkdtempSync(join(tmpdir(), 'react-tla-parity-'));
    try {
      for (const [name, text] of Object.entries(input.modules))
        writeFileSync(join(dir, name + '.tla'), text);
      writeFileSync(join(dir, 'Model.cfg'), input.config);
      const args = ['-json', '-workers', '1', '-config', 'Model.cfg'];
      if (input.graph) args.push('-dump', 'projected:' + input.graph, 'projection');
      const native = spawnSync(command.executable, [...args, input.root + '.tla'], {
        cwd: dir,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
      });
      if (native.error) throw native.error;
      const data = JSON.parse(native.stdout);
      for (const field of ['name', 'status', 'generated', 'distinct', 'queue', 'depth', 'loopTo'])
        deepStrictEqual(data[field], wasm.result[field], field + ' of ' + input.root);
      deepStrictEqual(native.status, wasm.result.exit);
      const path = join(dir, 'projection.json');
      deepStrictEqual(
        existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : undefined,
        wasm.graph,
      );
      deepStrictEqual(
        data.trace?.map(t => t.action),
        wasm.result.trace?.map(t => t.action?.name ?? null),
      );
      deepStrictEqual(
        data.trace?.map(t => t.state),
        wasm.result.trace?.map(t =>
          Object.fromEntries(wasm.model.vars.map((v, i) => [v.name, t.state[i]])),
        ),
      );
      count++;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    return wasm;
  });
});
afterAll(() => {
  if (spy) {
    spy.mockRestore();
    console.log('Native and WASM results matched for ' + count + ' checks');
  }
});
