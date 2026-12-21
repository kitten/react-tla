import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test } from 'vitest';
import { withScratch } from '../host-replay.mjs';
import { release } from '../../harness/adapter/load-react.mjs';

test('gesture availability uses the adapter’s React in each mode and rejects broken builds', async () => {
  await withScratch('gesture-entry-', async dir => {
    for (const name of ['harness/adapter/load-react.mjs', 'harness/package.json',
      'harness/probes/transform.mjs', 'harness/probes/manifest.json', 'kit/replay/capabilities.mjs']) {
      cpSync(new URL('../../' + name, import.meta.url), join(dir, name));
    }
    mkdirSync(join(dir, 'tree/l0/root-schedule'), { recursive: true });
    writeFileSync(join(dir, 'tree/l0/root-schedule/drive.mjs'), 'export const fixtures = [];');
    function install(prefix, body) {
      const target = join(dir, prefix, 'node_modules/react');
      mkdirSync(target, { recursive: true });
      writeFileSync(join(target, 'package.json'), JSON.stringify({ version: release.react }));
      writeFileSync(join(target, 'index.js'), body);
    }
    const version = 'exports.version = ' + JSON.stringify(release.react) + ';';
    install('', version);
    install('harness', version + 'if (process.env.NODE_ENV === "development") exports.unstable_startGestureTransition = () => {};');
    const url = pathToFileURL(join(dir, 'kit/replay/capabilities.mjs')).href;
    const { hasGestureEntry } = await import(url);
    expect(hasGestureEntry({ mode: 'development' })).toBe(true);
    expect(hasGestureEntry({ mode: 'production' })).toBe(false);
    for (const [index, body] of ['exports.version = "other"', version + 'exports.unstable_startGestureTransition = false;'].entries()) {
      install('harness', body);
      const fresh = await import(url + '?invalid=' + index);
      expect(() => fresh.hasGestureEntry({ mode: 'production' })).toThrow(/Invalid React release/);
    }
  });
});

test('gesture declarations agree with the update steps, including ordinary gesture-host work', async () => {
  const { requiresGesture } = await import('./capabilities.mjs');
  const ordinary = { id: 'ordinary', gestureHost: true, steps: [{ op: 'update', lane: 'sync' }] };
  const gesture = { id: 'gesture', gesture: true, steps: [{ op: 'update', lane: 'gesture' }] };
  expect(requiresGesture(ordinary)).toBe(false);
  expect(requiresGesture(gesture)).toBe(true);
  for (const fixture of [
    { ...ordinary, gesture: true }, { ...gesture, gesture: false }, { ...gesture, gestureHost: false },
    { ...gesture, steps: [{ op: 'flush', lane: 'gesture' }] },
  ]) expect(() => requiresGesture(fixture)).toThrow(/Invalid gesture prerequisite/);
});
