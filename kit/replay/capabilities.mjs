import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { release } from '../../harness/adapter/load-react.mjs';

const gestureFixtures = new Set(fixtures.filter(({ gesture }) => gesture).map(({ id }) => id));
const modules = {
  main: '../../.react/source/build/node_modules/react/index.js',
  release: '../../harness/node_modules/react/index.js',
};

export const gestureEntry = 'react.unstable_startGestureTransition';
export const gestureSkipReason = `Release ${release.react} has no gesture entry`;

const observed = new Map();

function hasGestureEntry({ source, mode }) {
  const key = `${source}/${mode}`;
  if (!observed.has(key)) {
    const file = fileURLToPath(new URL(modules[source], import.meta.url));
    const output = execFileSync(process.execPath, [
      '-e', 'console.log(typeof require(process.argv[1]).unstable_startGestureTransition === "function")', file,
    ], { encoding: 'utf8', env: { ...process.env, NODE_ENV: mode } });
    observed.set(key, output.trim() === 'true');
  }
  return observed.get(key);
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
