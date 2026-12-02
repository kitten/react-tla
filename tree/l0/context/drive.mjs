import { readFileSync } from 'node:fs';

export const fixtures = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));

export async function drive(exchange, fixture) {
  await exchange({ op: 'mount', fixture: fixture.id }, 'mounted');
  for (const step of fixture.steps) await exchange(step, 'stepped');
}

function parentOf(shape, node) {
  if (node <= 0) return -1;
  if (node === 1) return shape.p1 === 1 ? 0 : -1;
  return shape.p2 === 1 ? 0 : shape.p2 === 2 ? 1 : -1;
}

function collect(node, found) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'context-read') found[node.props.index] = node.props.reading;
  for (const child of node.children ?? []) collect(child, found);
}

export function makeContextFixture({ react, scheduler, reconciler }, host, root, emit) {
  const contexts = { a: react.createContext(0), b: react.createContext(0) };
  let shape = { p1: 0, p2: 0, r0: 'plain', r1: 'plain', r2: 'plain', c0: 'a', c1: 'a', c2: 'a' };
  const pending = [0, 0, 0];
  let innerProvider;
  const roles = () => [shape.r0, shape.r1, shape.r2];
  const names = () => [shape.c0, shape.c1, shape.c2];

  function Consumer({ index, name, children }) {
    const reading = react.useContext(contexts[name]);
    return react.createElement('context-read', { index, reading, context: name }, children);
  }

  function element(index) {
    const reuse = index === 1 && shape.reuseInnerProvider;
    if (reuse && innerProvider) return innerProvider;

    const children = [0, 1, 2]
      .filter((child) => parentOf(shape, child) === index)
      .map((child) => element(child));
    const role = roles()[index];
    const name = names()[index];
    if (role === 'provider') {
      const provider = react.createElement(contexts[name].Provider, { key: index, value: pending[index] }, children);
      if (reuse) innerProvider = provider;
      return provider;
    }
    if (role === 'consumer') {
      return react.createElement(Consumer, { key: index, index, name }, children);
    }
    return react.createElement(react.Fragment, { key: index }, children);
  }

  const render = () => {
    const roots = [0, 1, 2].filter((index) => parentOf(shape, index) < 0).map((index) => element(index));
    reconciler.updateContainer(react.createElement(react.Fragment, null, roots), root, null, null);
  };

  const flush = () => {
    host.drainMicrotasks();
    scheduler.unstable_flushAllWithoutAsserting();
    host.drainMicrotasks();
  };

  return {
    step(step) {
      if (step.op === 'arrange') {
        shape = { ...shape, ...step };
        innerProvider = undefined;
        emit('context-arrange', { p1: shape.p1, p2: shape.p2 });
        return;
      }
      if (step.op === 'offer') {
        if (roles()[step.fiber] !== 'provider') throw new Error('Offer on a node that is not a provider');
        if (step.fiber !== 0 && pending[step.fiber] !== step.value) innerProvider = undefined;
        pending[step.fiber] = step.value;
        emit('context-offer', { fiber: step.fiber, value: step.value });
        return;
      }
      if (step.op !== 'commit') throw new Error(`Unknown context fixture step: ${step.op}`);
      render();
      flush();
      const found = [];
      for (const child of host.container.children) collect(child, found);
      const readings = [0, 1, 2].map((index) => found[index] ?? 0);
      emit('context-commit', { readings });
      if ([step.read0, step.read1, step.read2].some((value) => value !== undefined) &&
          (readings[0] !== step.read0 || readings[1] !== step.read1 || readings[2] !== step.read2)) {
        throw new Error(`Context readings ${readings.join(',')} did not match the fixture`);
      }
    },
  };
}
