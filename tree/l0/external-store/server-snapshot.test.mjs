import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeTextSync} from '../../../kit/host-replay.mjs';

const script = fileURLToPath(new URL('./server-snapshot.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test(`external store server snapshots ${source} ${mode}`, () => {
      const {traces} = JSON.parse(observeTextSync(script, [source, mode], mode, 15000));
      expect(traces.map(trace => trace[0].state.scenario))
        .toEqual(['equal', 'changed', 'missing', 'throw', 'mismatch', 'separate', 'split']);
      expect(traces[5][2].state).toMatchObject({hydrationText: 'one', retained: true, commits: ['one', 'three'], recovery: 'none'});
      expect(traces[6][2].state).toMatchObject({hydrationText: 'three', retained: false, commits: ['three'], recovery: 'mismatch'});
    }, 20000);
  }
}
