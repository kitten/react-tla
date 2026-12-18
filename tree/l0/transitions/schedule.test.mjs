import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { observeJson } from '../../../kit/host-replay.mjs';

const script = fileURLToPath(new URL('./observe-schedule.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test(`${source} ${mode} pending, suspension, store, passive, patches and interruption`, async () => {
      const report = await observeJson(script, [source, mode], mode);
      expect(report.interrupt).toEqual(['', '2', '12']);
      expect(report.groups.map(group => group.frames[1].view)).toEqual(['fallback', 'content', 'fallback']);
      expect(report.optimistic[2]).toEqual({title: 'second', tag: 2});
    }, 15000);
  }
}
