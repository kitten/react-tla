import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

for (const [name, script, probe] of [
  ['fragment', './fragment.mjs', false],
  ['plugins', './plugins.mjs', false],
  ['replay', './replay.mjs', true],
  ['animations', '../animated-host/animations.mjs', true],
]) {
  test('Chromium ' + name, () => {
    const path = fileURLToPath(new URL(script, import.meta.url));
    const output = execFileSync(process.execPath, [path], {encoding: 'utf8', timeout: 60000});
    const runs = output.trim().split('\n').map(line => JSON.parse(line));
    const sources = probe ? ['main', 'release', 'main'] : ['main', 'release'];
    expect(runs.map(({source, mode}) => [source, mode])).toEqual(
      sources.flatMap(source => [[source, 'development'], [source, 'production']])
    );
  }, 65000);
}
