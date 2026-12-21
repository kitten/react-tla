import { isDeepStrictEqual } from 'node:util';
import { fixtures } from '../../tree/l0/strict-mode/drive.mjs';

// Predict the projection retained by strict-mode/conformance.mjs. The adapter
// records host effects on both builds and internal lanes only for ordinary
// pinned steps. The subscription window has no internal lane projection.
export function strictModeEvidence({ observed, source, mode }, id) {
  const fixture = fixtures.find(f => f.id === id);
  if (!fixture) return false;
  const dev = mode === 'development';
  const replay = dev && fixture.strict;
  const render = n => replay ? [['render', n], ['render', n]] : [['render', n]];
  const internal = { renders: [2], commits: [2], pending: [0], ...(dev ? { profilePasses: [2] } : {}) };
  if (fixture.reader) {
    const subscribe = [['setup', 'sub'], ['setup', 'writer']];
    const trace = [...render(7), ['publish', 7], ...subscribe];
    if (replay) trace.push(['cleanup', 'sub'], ['cleanup', 'writer'], ['write', [8, 0]], ...subscribe);
    const refresh = replay && fixture.reader === 'store';
    if (refresh) trace.push(...render(8), ['publish', 8]);
    return isDeepStrictEqual(observed, [{ step: 'mount', value: refresh ? 8 : 7, trace }]);
  }
  let before = 0;
  const samples = fixture.steps.map(({ op: step }) => {
    const mount = step === 'mount' || step === 'remount';
    const value = mount ? 7 : step === 'unmount' ? 0 : 8;
    const trace = value === 0 ? [] : render(value);
    const effect = (kind, op, n) => {
      if (fixture[kind] && step !== 'same-deps') trace.push([op, [kind, n]]);
    };
    if (!mount) effect('layout', 'cleanup', before);
    trace.push(['publish', value]);
    if (value) effect('layout', 'setup', value);
    if (!mount) effect('passive', 'cleanup', before);
    if (value) effect('passive', 'setup', value);
    if (mount && replay) {
      for (const op of ['cleanup', 'setup']) {
        effect('layout', op, value);
        effect('passive', op, value);
      }
    }
    before = value;
    return { step, value, trace, ...(source === 'main' ? { internal } : {}) };
  });
  return isDeepStrictEqual(observed, samples);
}
