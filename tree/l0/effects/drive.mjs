import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

const codes = (calls) => {
  const found = [0, 0, 0, 0, 0, 0];
  calls.forEach((code, index) => {
    found[index] = code;
  });
  return found;
};

export function makeEffectsFixture({ react, scheduler, reconciler }, host, root, emit) {
  let kinds = ['none', 'none', 'none'];
  let deps = [0, 0, 0];
  let show = false;
  let Effects = null;
  const layoutCalls = [];
  const passiveCalls = [];

  function hook(slot, kind) {
    const value = deps[slot];
    const bucket = kind === 'layout' ? layoutCalls : passiveCalls;
    const run = () => {
      bucket.push(slot + 4);
      return () => bucket.push(slot + 1);
    };
    if (kind === 'layout') react.useLayoutEffect(run, [value]);
    else if (kind === 'passive') react.useEffect(run, [value]);
  }

  function bind() {
    const captured = kinds.slice();
    Effects = function EffectList() {
      hook(0, captured[0]);
      hook(1, captured[1]);
      hook(2, captured[2]);
      return null;
    };
  }

  function App() {
    if (!show || Effects === null) return null;
    return react.createElement(Effects);
  }

  const render = () => {
    reconciler.updateContainer(react.createElement(App), root, null, null);
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  };

  const flushPassive = () => {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  };

  const take = (bucket) => {
    const found = bucket.splice(0, bucket.length);
    if (found.length > 6) throw new Error(`Effect list is longer than 6: ${found.join(',')}`);
    return codes(found);
  };

  const expect = (step, found) => {
    if (!['e0', 'e1', 'e2', 'e3', 'e4', 'e5'].some((name) => step[name] !== undefined)) return;
    const wanted = codes([step.e0 ?? 0, step.e1 ?? 0, step.e2 ?? 0, step.e3 ?? 0, step.e4 ?? 0, step.e5 ?? 0]);
    if (wanted.some((code, index) => code !== found[index])) {
      throw new Error(`Effect list ${found.join(',')} did not match the fixture`);
    }
  };

  return {
    step(step) {
      if (step.op === 'arrange') {
        kinds = [step.k0 ?? 'none', step.k1 ?? 'none', step.k2 ?? 'none'];
        Effects = null;
        bind();
        emit('effects-arrange', { k0: kinds[0], k1: kinds[1], k2: kinds[2] });
        return;
      }
      if (step.op === 'mount' || step.op === 'update') {
        deps = [step.d0 ?? 0, step.d1 ?? 0, step.d2 ?? 0];
        show = true;
        render();
        const layout = take(layoutCalls);
        emit('effects-layout', { codes: layout });
        expect(step, layout);
        return;
      }
      if (step.op === 'unmount') {
        show = false;
        render();
        const layout = take(layoutCalls);
        emit('effects-layout', { codes: layout });
        expect(step, layout);
        return;
      }
      if (step.op !== 'passive') throw new Error(`Unknown effects fixture step: ${step.op}`);
      flushPassive();
      const passive = take(passiveCalls);
      emit('effects-passive', { codes: passive });
      expect(step, passive);
    },
  };
}
