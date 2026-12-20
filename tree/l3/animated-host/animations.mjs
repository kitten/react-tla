import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {runBrowser} from '../browser-host/browser.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

async function observe({probed}) {
  const {createElement: h, ViewTransition, useOptimistic, useLayoutEffect, startTransition,
    unstable_startGestureTransition: gesture} = React;
  const main = document.querySelector('main');
  const styles = document.createElement('style');
  styles.textContent = `
    @keyframes brighten { from { opacity: 0 } to { opacity: 1 } }
    ::view-transition-new(outer), ::view-transition-new(inner) {
      animation: brighten 120ms linear both;
    }
    .frame { display:block; background: #eee; width:240px; height:120px; }
    .chip { display:block; height:40px; background:#ccc; }
  `;
  document.head.append(styles);
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const wait = async predicate => {
    for (let i = 0; i < 100; i++) {
      if (predicate()) return;
      await frame();
    }
    throw new Error('Expected browser animation');
  };
  const root = Client.createRoot(main);
  const transitions = [];
  const start = document.startViewTransition.bind(document);
  document.startViewTransition = options => {
    const transition = start(options);
    transitions.push(transition);
    return transition;
  };
  const callbacks = [];
  const report = label => instance => callbacks.push(label + ':' + instance.name);
  let outer = ViewTransition, inner = ViewTransition;
  if (probed) {
    const load = text => import('data:text/javascript,' + encodeURIComponent(text));
    outer = (await load(window.forks[0])).unstable_ViewTransition;
    inner = (await load(window.forks[1])).unstable_ViewTransition;
  }
  function scene(text) {
    return h(outer, {name: 'outer', onUpdate: report('outer')},
      h('div', {className: 'frame'}, text, h(inner, {name: 'inner', onUpdate: report('inner')},
        h('div', {className: 'chip', style: {width: text === 'a' ? '80px' : '120px'}}, text))));
  }
  const traces = [];
  const animation = [{state: {phase: 'start', scenario: probed ? 'alias' : 'public'}}];
  DOM.flushSync(() => root.render(scene('a')));
  animation.push({state: {phase: 'mount', text: main.textContent, same: outer === ViewTransition && inner === ViewTransition,
    aliasPresent: React.unstable_ViewTransition !== undefined}});
  startTransition(() => root.render(scene('b')));
  await wait(() => transitions.length);
  await transitions[0].ready;
  const animations = document.getAnimations().filter(a => a.animationName === 'brighten');
  const names = animations.map(a => a.effect.pseudoElement).sort();
  for (const anim of animations) anim.pause();
  for (const time of [0, 60, 120]) {
    for (const anim of animations) anim.currentTime = time;
    const opacity = names.map(name => getComputedStyle(document.documentElement, name).opacity);
    animation.push({state: {phase: 'sample', text: main.textContent, time, opacity, names}});
  }
  for (const anim of animations) anim.finish();
  await transitions[0].finished;
  animation.push({state: {phase: 'done', text: main.textContent, callbacks: [...callbacks],
    running: document.getAnimations().filter(a => a.animationName === 'brighten').length}});
  traces.push(animation);
  DOM.flushSync(() => root.render(null));

  if (!probed && !gesture) traces.push([{state: {scenario: 'gesture', phase: 'start'}},
    {state: {phase: 'absent', supported: false}}]);
  if (!probed && gesture) for (const offset of [50, 75]) {
    const trace = [{state: {scenario: 'gesture', phase: 'start', offset}}];
    const base = transitions.length;
    let push;
    const layouts = [];
    const controlled = [];
    const cleaned = [];
    const timeline = {currentTime: 0, animate(animation) {
      animation.pause();
      animation.currentTime = 25;
      controlled.push(animation);
      return () => cleaned.push(animation);
    }};
    function App() {
      const [value, set] = useOptimistic('a');
      push = set;
      useLayoutEffect(() => { layouts.push(value); }, [value]);
      return scene(value);
    }
    DOM.flushSync(() => root.render(h(App)));
    const release = gesture(timeline, () => push('b'));
    await wait(() => transitions.length > base);
    const transition = transitions[base];
    await transition.ready;
    await wait(() => controlled.length);
    const named = controlled.filter(a => names.includes(a.effect.pseudoElement));
    trace.push({state: {phase: 'preview', supported: true, text: main.textContent, layouts: [...layouts],
      names: named.map(a => a.effect.pseudoElement).sort(),
      reverse: named.every(a => a.effect.getTiming().direction === 'reverse')}});
    timeline.currentTime = offset;
    controlled.forEach(a => { a.currentTime = offset; });
    release();
    await transition.finished;
    await frame();
    await frame();
    if (transitions.length > base + 1) await transitions.at(-1).finished;
    trace.push({state: {phase: 'done', text: main.textContent, layouts,
      clean: cleaned.length === controlled.length && controlled.every(a => cleaned.includes(a)),
      stopped: controlled.every(a => a.playState === 'idle')}});
    traces.push(trace);
    DOM.flushSync(() => root.render(null));
  }
  root.unmount();
  return traces;
}

// Evaluate the two alias clauses against their pinned binding sources.
function addForks(code) {
  const cwd = new URL('../../../.react/source/', import.meta.url);
  const read = path => execFileSync('git', ['show', 'HEAD:packages/' + path], {cwd, encoding: 'utf8'});
  const client = read('react/index.fb.js').match(/ViewTransition as unstable_ViewTransition/)[0];
  const server = read('react/src/ReactServer.fb.js').match(/REACT_VIEW_TRANSITION_TYPE as unstable_ViewTransition/)[0];
  const symbol = read('shared/ReactSymbols.js').match(/REACT_VIEW_TRANSITION_TYPE: symbol = (Symbol.for\([^)]*\))/)[1];
  const forks = [
    `const ViewTransition = window.React.ViewTransition; export {${client}};`,
    `const REACT_VIEW_TRANSITION_TYPE = ${symbol}; export {${server}};`,
  ];
  return code + '\nwindow.forks = ' + JSON.stringify(forks) + ';';
}
function verify(traces, source) {
  const rejects = structuredClone(traces);
  for (const trace of rejects) {
    const {scenario, offset} = trace[0].state;
    if (scenario === 'public') trace[3].state.opacity[0] = '1';
    else if (scenario === 'alias') trace[1].state.same = false;
    else if (offset === undefined) trace[1].state.supported = true;
    else trace[2].state.layouts = offset === 50 ? ['a', 'b', 'a'] : ['a'];
  }
  assert.equal(traces.length, traces[0][0].state.scenario === 'alias' ? 1 : source === 'main' ? 3 : 2);
  checkObservations('l3/animated-host/AnimatedHost', traces, {
    rejects, configure: text => source === 'release' ? text.replace('TRUE', 'FALSE') : text,
  });
}
await runBrowser(observe, verify);
await runBrowser(observe, verify, addForks);
