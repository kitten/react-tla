import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {requireReplayBuild} from '../../../src/models/replay/replay-build.mjs';

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    for (const [name, target, ...flags] of [
      ['taint', 'node', '--expose-gc'],
      ['debug', 'node'], ['debug', 'node', '--disallow-code-generation-from-strings'],
      ['debug', 'browser'], ['debug', 'browser', '--disallow-code-generation-from-strings'],
    ]) {
      const script = fileURLToPath(new URL('./' + name + '.mjs', import.meta.url));
      test(
        [name, target, source, mode, ...flags].join(' '), () => {
          if (source === 'main') {
            requireReplayBuild('flight');
            if (target === 'browser') requireReplayBuild('devtools');
          }
          const output = execFileSync(process.execPath,
            ['--conditions=react-server', ...flags, script, source, mode, target], {
              env: {...process.env, NODE_ENV: mode}, encoding: 'utf8', timeout: 15000,
            });
          const {trace, controls} = JSON.parse(output);
          expect(controls).toBe(name === 'taint' ? 3 : 2);
          expect(trace).toHaveLength(name === 'taint' ? 7 : 5);
        }, 20000);
    }
  }
}
