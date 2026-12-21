import { execFileSync } from 'node:child_process';
import { fixtures } from '../../tree/l0/root-schedule/drive.mjs';
import { release, resolveReleaseRequire } from '../../harness/adapter/load-react.mjs';

export function requiresGesture(fixture) {
  const usesGesture = fixture.steps.some(step => step.op === 'update' && step.lane === 'gesture');
  if (Boolean(fixture.gesture) !== usesGesture || (usesGesture && fixture.gestureHost === false)) {
    throw new Error('Invalid gesture prerequisite for ' + fixture.id);
  }
  return usesGesture;
}

const gestureFixtures = new Set(fixtures.filter(requiresGesture).map(({ id }) => id));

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

function releaseGesture(check) {
  const { id, source, mode, hostMode } = check;
  const [leaf, fixture] = id.split('/');
  return leaf === 'root-schedule' && gestureFixtures.has(fixture) &&
    id === `${leaf}/${fixture}/${source}/${mode}/${hostMode}` &&
    source === 'release' && ['development', 'production'].includes(mode) &&
    ['mutation', 'persistence'].includes(hostMode);
}

function availability(check, hasEntry) {
  return hasEntry === undefined ? hasGestureEntry(check) : hasEntry(gestureEntry);
}

export function missingGesture(check, hasEntry) {
  // A direct query may omit configuration fields. Determine whether the
  // probe is needed from the fixture ID before comparing any supplied fields.
  const [leaf, fixture, source, mode, hostMode] = check.id.split('/');
  if (leaf !== 'root-schedule' || !gestureFixtures.has(fixture) ||
      (source !== 'release' && check.source !== 'release')) return false;
  const selected = { source, mode, hostMode, ...check };
  return !releaseGesture(selected) || availability(selected, hasEntry) !== true;
}

const skipFields = new Set(['id', 'sourceTag', 'level', 'source', 'mode', 'hostMode', 'status', 'capability', 'reason']);

export function permitsSkip(check, hasEntry) {
  return check.capability === gestureEntry && check.reason === gestureSkipReason &&
    Object.keys(check).every(key => skipFields.has(key)) && releaseGesture(check) && availability(check, hasEntry) === false;
}
