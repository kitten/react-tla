import {mkdirSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {expect, test} from 'vitest';
import {withScratch} from '../../kit/host-replay.mjs';
import {requireReplayBuild} from '../../src/models/replay/replay-build.mjs';

test('a replay identifies the required build for an absent or stale pin stamp', () => {
  withScratch('replay-stamp-', root => {
    writeFileSync(join(root, 'react.sha'), 'current\n');
    const check = () => requireReplayBuild('compiler', root);
    expect(check).toThrow(/missing.*pnpm build compiler for current/);
    const stamp = join(root, '.react', 'compiler.sha');
    mkdirSync(join(root, '.react'));
    writeFileSync(stamp, 'old\n');
    expect(check).toThrow(/stale.*pnpm build compiler for current/);
    writeFileSync(stamp, 'current\n');
    expect(check).not.toThrow();
  });
});
