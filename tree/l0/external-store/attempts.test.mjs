import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeJson} from '../../../kit/host-replay.mjs';

for (const source of ['main', 'release']) {
  for (const mode of ['production', 'development']) {
    test('binding attempts and hydration listeners ' + source + ' ' + mode, async () => {
      const probe = name => observeJson(fileURLToPath(new URL(name + '.mjs', import.meta.url)), [source, mode], mode);
      const {captures} = await probe('attempts');
      expect(captures.map(c => c.rows.length)).toEqual([13, 15]);
      for (const {word} of captures) {
        expect(word[1].attempts).toEqual([]);
        expect(word.at(-1)).toMatchObject({active: [], pending: [], delivered: 1});
      }
      const {traces, abandoned} = await probe('hydration-ownership');
      expect(traces[1].find(r => r.state.phase === 'retry').state.provisional).toEqual([1, 2]);
      expect(traces[1].find(r => r.state.phase === 'ready').state).toMatchObject({
        recovered: 1, retained: false, active: [2], provisional: [],
      });
      expect(traces[1].find(r => r.state.phase === 'updated').state.notified).toEqual([2]);
      expect(traces.map(t => t.at(-1).state.notified)).toEqual([[1], [2], [1]]);
      expect(traces[2].find(r => r.state.phase === 'ready').state.commits).toEqual(['one', 'three']);
      expect(abandoned.at(-1).state).toMatchObject({active: [1], committed: []});
    }, 20000);
  }
}
