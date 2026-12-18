import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeJson} from '../../../kit/host-replay.mjs';

const script = fileURLToPath(new URL('hook-observations.mjs', import.meta.url));
for (const source of ['main','release']) {
  for (const mode of ['development','production']) {
    test('hook observations ' + source + ' ' + mode, async () => {
      const {mounts, dispatch, cache, comparisons} = await observeJson(script, [source, mode], mode);
      expect(mounts).toHaveLength(12);
      expect(dispatch).toHaveLength(220);
      const equal = dispatch.filter(r => r.site === 'event' && r.pending === 'none' && r.name === 'nanNan');
      expect(equal.map(r => [r.kind, r.entries, r.frames])).toEqual([['reducer',1,0], ['state',0,0]]);
      expect(cache).toContainEqual({dep: 'aborted', hit: true, refCell: true});
      expect(comparisons.filter(c => c.skip)).toEqual([{compared: true, refChanged: false, work: false, skip: true}]);
    }, 30000);
  }
}
