import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeJson} from '../../../kit/host-replay.mjs';

const script = fileURLToPath(new URL('observe-publication.mjs', import.meta.url));

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test('store publication ' + source + ' ' + mode, async () => {
      const {review, gap, deferred, split} = await observeJson(script, [source, mode], mode);
      expect(review.word).toContainEqual(['Review', 'v1', true]);
      expect(gap.word).toContainEqual(['Refresh', 'v1', true]);
      expect(deferred.word).toContainEqual(['Notify', 'v1', true]);
      expect(split.word.slice(0, 2)).toEqual([['ReadSync', 'v1', 'v1'], ['Publish', 'server']]);
      expect(split.rejected).toBe(true);
    }, 20000);
  }
}
