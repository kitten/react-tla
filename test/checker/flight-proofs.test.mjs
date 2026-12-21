import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from 'vitest';
import { withScratch } from '../../kit/host-replay.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const script = 'scripts/check/acceptance/flight-proofs.mjs';
const wire = 'tree/l4/flight-wire';

test('a different theorem or imported definition cannot inherit the same proof count', () => {
  withScratch('proof-inventory-', dir => {
    const cli = join(dir, script);
    mkdirSync(dirname(cli), { recursive: true });
    copyFileSync(join(root, script), cli);
    mkdirSync(join(dir, wire), { recursive: true });
    for (const name of readdirSync(join(root, wire)).filter(name => name.endsWith('.tla')))
      copyFileSync(join(root, wire, name), join(dir, wire, name));
    const reject = (name, change) => {
      const path = join(dir, wire, name);
      const source = readFileSync(path, 'utf8');
      const changed = change(source);
      expect(changed).not.toBe(source);
      writeFileSync(path, changed);
      const result = spawnSync(process.execPath, [cli], { cwd: dir, encoding: 'utf8' });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain('Review changed Flight proof statements');
      writeFileSync(path, source);
    };
    reject('FlightEmptyItemProof.tla', source => {
      const binary = source.slice(source.indexOf('THEOREM BinaryAppend'), source.indexOf('THEOREM CloseAppend'));
      return source.replace(/THEOREM CloseAppend[\s\S]*?(?=THEOREM LaterClose)/,
        binary.replace('BinaryAppend', 'CloseAppend'));
    });
    reject('FlightEmptyItemCore.tla', source => source.replace('Rw("close", s)', 'Rw("item", s)'));
  });
});
