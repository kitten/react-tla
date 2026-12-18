import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {observeJson} from '../../../kit/host-replay.mjs';

const capture = fileURLToPath(new URL('./observe-lifetime.mjs', import.meta.url));
const hydrate = fileURLToPath(new URL('./observe-lifetime-hydration.mjs', import.meta.url));

for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test(`${source} ${mode} child and Suspense lifetimes`, async () => {
      const traces = await observeJson(capture, [source, mode], mode);
      expect(Object.keys(traces)).toHaveLength(35);
      expect(traces['duplicate-key'][0].warned).toBe(mode === 'development');
      expect(traces['suspense-late-return']).toHaveLength(5);
    }, 20000);

    test(`${source} ${mode} portal lifetimes under a hydrated owner`, async () => {
      const frames = await observeJson(hydrate, [source, mode], mode);
      expect(frames).toHaveLength(5);
    }, 20000);
  }
}
