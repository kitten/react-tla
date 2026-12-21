import { checkFixture } from './checks.mjs';

export const effectsAlphabet = ['mount', 'update', 'unmount', 'flush'];

export function effectsGrammar(word) {
  let stage = 'open';
  let ending = false;
  for (const symbol of word) {
    if (symbol === 'flush') {
      if (stage !== 'pending') return false;
      stage = ending ? 'gone' : 'settled';
    } else {
      if (symbol === 'mount' ? stage !== 'open' : stage !== 'settled') return false;
      if (!['mount', 'update', 'unmount'].includes(symbol)) return false;
      ending = symbol === 'unmount';
      stage = 'pending';
    }
  }
  return true;
}

export function effectsFixture(word) {
  if (!effectsGrammar(word)) throw new Error('Invalid effects word');
  let dep = 1;
  return {
    steps: [
      { op: 'arrange', k0: 'layout', k1: 'layout', k2: 'passive' },
      ...word.map((symbol) => {
        if (symbol === 'flush') return { op: 'passive' };
        if (symbol === 'unmount') return { op: 'unmount' };
        if (symbol === 'update') dep = 3 - dep;
        return { op: symbol, d0: dep, d1: 1, d2: dep };
      }),
    ],
  };
}

const observedCodes = (codes) =>
  Array.isArray(codes) && codes.length === 6 &&
  Array.from(codes).every((code) => Number.isInteger(code) && code >= 0 && code <= 6);

function effectObservations(trace) {
  return trace.filter(({ event }) =>
    event === 'host:effects-arrange' || event === 'host:effects-layout' || event === 'host:effects-passive');
}

function matchesArrangement(step, observation) {
  return observation?.event === 'host:effects-arrange' &&
    ['k0', 'k1', 'k2'].every(key => observation[key] === (step[key] ?? 'none'));
}

export function matchesEffectFixture(steps, trace) {
  const observations = effectObservations(trace);
  return observations.length === steps.length && steps.every((step, i) => {
    const observation = observations[i];
    if (step.op === 'arrange') return matchesArrangement(step, observation);
    const expected = step.op === 'passive' ? 'host:effects-passive' : 'host:effects-layout';
    return observation.event === expected && observedCodes(observation.codes) &&
      observation.codes.every((code, slot) => code === (step[`e${slot}`] ?? 0));
  });
}

const modelCache = new Map();

export function checkGeneratedEffects(word, trace) {
  const { steps } = effectsFixture(word);
  const [arrange, ...actions] = steps;
  const observations = effectObservations(trace);
  const [arranged, ...lists] = observations;
  if (!matchesArrangement(arrange, arranged) ||
      lists.length !== actions.length) {
    return { accepted: false, finding: 'Effect observations do not match the input steps' };
  }
  const model = [arrange];
  for (const [index, step] of actions.entries()) {
    const { event, codes } = lists[index];
    const expectedEvent = step.op === 'passive' ? 'host:effects-passive' : 'host:effects-layout';
    if (event !== expectedEvent || !observedCodes(codes)) {
      return { accepted: false, finding: `Invalid effect observation for step ${index + 1} (${step.op})` };
    }
    model.push({ ...step, ...Object.fromEntries(codes.map((code, i) => [`e${i}`, code])) });
  }
  const key = JSON.stringify(model);
  if (!modelCache.has(key)) modelCache.set(key, checkFixture(model).accepted);
  return modelCache.get(key)
    ? { accepted: true }
    : { accepted: false, finding: 'Effect lists do not match the model for this input' };
}

export function prepareEffectsReplay(word) {
  const [arrange] = effectsFixture([]).steps;
  const steps = [arrange];
  const windows = [];
  let lifetime = null;
  for (const symbol of word) {
    if (symbol === 'mount' || symbol === 'update' || (symbol === 'unmount' && lifetime)) {
      const op = symbol === 'unmount' ? 'unmount' : lifetime ? 'update' : 'mount';
      if (!lifetime) {
        lifetime = { actions: [], indices: [] };
        windows.push(lifetime);
      }
      lifetime.actions.push(op, 'flush');
      lifetime.indices.push(steps.length, steps.length + 1);
      steps.push(...effectsFixture(lifetime.actions).steps.slice(-2));
      if (op === 'unmount') lifetime = null;
    } else {
      if (symbol !== 'flush' && symbol !== 'unmount') throw new Error(`Unknown effect word: ${symbol}`);
      const op = symbol === 'flush' ? 'passive' : 'unmount';
      windows.push({ idle: op, index: steps.length });
      steps.push({ op });
    }
  }
  return { steps, windows };
}

export function checkEffectsReplay(fixture, trace) {
  const observations = effectObservations(trace);
  if (observations.length !== fixture.steps.length || !matchesArrangement(fixture.steps[0], observations[0])) {
    return { accepted: false, finding: 'Effect observations do not match the input steps' };
  }
  for (const window of fixture.windows) {
    if (window.idle) {
      const { event, codes } = observations[window.index];
      const expected = window.idle === 'passive' ? 'host:effects-passive' : 'host:effects-layout';
      if (event !== expected || !observedCodes(codes) || codes.some(Boolean)) {
        return { accepted: false, finding: 'An idle effect operation produced cleanup or setup' };
      }
    } else {
      const result = checkGeneratedEffects(window.actions, [observations[0], ...window.indices.map((i) => observations[i])]);
      if (!result.accepted) return result;
    }
  }
  return { accepted: true };
}
