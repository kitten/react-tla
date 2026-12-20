import {setImmediate} from 'node:timers/promises';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

export async function rootFlush(fork, api, React, priorities) {
  const {createElement: h, useState} = React;
  const {flushSync, unstable_runWithPriority: run} = api;
  const {ContinuousEventPriority, IdleEventPriority} = priorities;
  const seeds = fork === 'npm' ? ['', 'D'] : ['', 'D', 'I', 'C', 'ID', 'DI', 'IC', 'CI'];
  const containers = [document.createElement('div'), document.createElement('div')];
  const roots = containers.map(node => api.createRoot(node));
  const append = [];
  function Output({index}) {
    const [word, setWord] = useState('');
    append[index] = letter => setWord(previous => previous + letter);
    return word;
  }
  const shown = () => containers.map(node => [...node.textContent]);
  const traces = [];
  try {
    for (const left of seeds) for (const right of seeds) {
      for (let mask = 0; mask < 4; mask++) {
        const queues = [[...left], [...right]];
        const sync = [Boolean(mask & 1), Boolean(mask & 2)];
        flushSync(() => roots.forEach((root, index) => {
          root.render(h(Output, {key: traces.length, index}));
        }));
        queues.forEach((letters, i) => {
          for (const letter of letters) {
            if (letter === 'D') append[i](letter);
            else run(letter === 'I' ? IdleEventPriority : ContinuousEventPriority, () => append[i](letter));
          }
        });
        const trace = [{state: {fork, queues, sync, phase: 'queued', shown: shown()}}];
        flushSync(() => sync.forEach((selected, i) => {
          if (selected) append[i]('S');
        }));
        trace.push({state: {phase: 'flush', shown: shown()}});
        const pending = () => queues.some((q, i) =>
          containers[i].textContent.length < q.length + Number(sync[i]));
        for (let spin = 0; pending() && spin < 100; spin++) await setImmediate();
        trace.push({state: {phase: 'settled', shown: shown()}});
        traces.push(trace);
      }
    }
  } finally {
    for (const root of roots) root.unmount();
  }
  const rejects = [];
  function reject(left, right, step, root, values) {
    const trace = traces.find(([{state}]) => state.sync[0] && !state.sync[1] &&
      state.queues[0].join('') === left && state.queues[1].join('') === right);
    const bad = structuredClone(trace);
    bad[step].state.shown[root] = values;
    rejects.push(bad);
  }
  reject('D', 'D', 1, 0, ['S']);
  reject('D', 'D', 1, 1, ['D']);
  reject('D', 'D', 2, 0, ['S', 'D']);
  if (fork !== 'npm') {
    reject('IC', '', 1, 0, ['I', 'C', 'S']);
    reject('CI', '', 1, 0, ['S']);
    reject('ID', '', 2, 0, ['D', 'S', 'I']);
  }
  checkObservations('l3/fb-client/RootFlush', traces, {rejects});
  return {fork, cases: traces.length, controls: rejects.length};
}
