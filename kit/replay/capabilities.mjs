import { execFileSync } from 'node:child_process';
import { fixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { release, resolveReleaseRequire } from '../../harness/adapter/load-react.mjs';

const gestureFixtures = new Set(fixtures.filter(({ gesture }) => gesture).map(({ id }) => id));

export const gestureEntry = 'react.unstable_startGestureTransition';
export const gestureSkipReason = `Release ${release.react} has no gesture entry`;

const observed = new Map();

export function hasGestureEntry({ mode }) {
  if (!observed.has(mode)) {
    const requireRelease = resolveReleaseRequire();
    const file = requireRelease.resolve('react');
    const output = execFileSync(process.execPath, [
      '-e', 'const react = require(process.argv[1]); console.log(JSON.stringify([react.version, typeof react.unstable_startGestureTransition]))', file,
    ], { encoding: 'utf8', env: { ...process.env, NODE_ENV: mode } });
    const [version, type] = JSON.parse(output);
    if (version !== release.react || requireRelease('react/package.json').version !== release.react ||
        !['function', 'undefined'].includes(type)) {
      throw new Error('Invalid React release or gesture entry at ' + file);
    }
    observed.set(mode, type === 'function');
  }
  return observed.get(mode);
}

export function permitsSkip(check, hasEntry = hasGestureEntry) {
  const { id, source, mode, hostMode, capability, reason } = check;
  const [leaf, fixture] = id.split('/');
  return leaf === 'root-schedule' && gestureFixtures.has(fixture) &&
    id === `${leaf}/${fixture}/${source}/${mode}/${hostMode}` &&
    source === 'release' && ['development', 'production'].includes(mode) &&
    ['mutation', 'persistence'].includes(hostMode) &&
    capability === gestureEntry && reason === gestureSkipReason && !hasEntry(check);
}
