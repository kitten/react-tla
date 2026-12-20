import { execFileSync } from 'node:child_process';
import { expect, test } from 'vitest';

for (const source of ['main', 'release']) {
  test.each(['development', 'production'])('public DOM witnesses ' + source + ' %s', mode => {
    const output = execFileSync(process.execPath, ['conformance/observations/store-seal/dom-witnesses.mjs', source], {
      env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8',
    });
    expect(output).toContain('portal, key and store observations matched');
  });
}
