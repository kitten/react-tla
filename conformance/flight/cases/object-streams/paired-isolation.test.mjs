import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

function run(file, mode, ...args) {
  return execFileSync(process.execPath, [fileURLToPath(new URL(file, import.meta.url)), ...args], {
    env: { ...process.env, NODE_ENV: mode },
    encoding: 'utf8',
  });
}

for (const target of ['pin', 'release']) {
  test.each(['development', 'production'])(
    target + ' %s retains the R-100 counterexample only at the final payload boundary',
    mode => {
      const result = JSON.parse(run('../../../../examples/flight/retained-view.mjs', mode, target));
      expect(result).toMatchObject({
        target,
        mode,
        body: 34,
        cuts: result.prefix + 35,
        detachedAt: result.prefix + 30,
        copyPreserved: true,
      });
    },
  );
}

test('paired adapter preserves both drains for each cut and demand schedule', () => {
  expect(run('paired-isolation.mjs', 'production')).toContain('628 isolated paired drains');
});
