import assert from 'node:assert/strict';
import {runBrowser} from './browser.mjs';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

async function observe({probed}) {
  const {Suspense, useLayoutEffect, createElement: h} = React;
  const traces = [];
  for (const clear of [false, true]) {
    const target = document.querySelector('main');
    target.innerHTML = '<!--$--><button>target</button><!--/$-->';
    const marker = target.firstChild;
    const button = target.querySelector('button');
    const native = new Map(), events = [];
    function send(type, detail) {
      const event = new MouseEvent(type, {bubbles: true, detail});
      native.set(detail, event);
      button.dispatchEvent(event);
    }
    function record({nativeEvent: event}) {
      events.push((event === native.get(event.detail) ? 'native' : 'clone') + event.detail);
    }
    let ready = false;
    const shell = Promise.withResolvers(), deferred = Promise.withResolvers(), commit = Promise.withResolvers();
    function Child() {
      useLayoutEffect(() => {
        events.push('layout');
        send('click', 3);
        queueMicrotask(() => events.push('microtask'));
        commit.resolve();
      }, []);
      if (!ready) throw deferred.promise;
      return h('button', {onClick: record, onMouseOver: record}, 'target');
    }
    function App() {
      useLayoutEffect(() => { shell.resolve(); }, []);
      return h(Suspense, {fallback: null}, h(Child));
    }
    window.reportNotice = (node, detail) => {
      if (node === marker) events.push('notify' + detail);
    };
    window.reportFlush = () => events.push('flush');
    const root = Client.hydrateRoot(target, h(App), {onRecoverableError: e => { throw e; }});
    await shell.promise;
    send('mouseover', 1);
    send(clear ? 'mouseout' : 'mouseover', 2);
    events.push('blocked');
    ready = true;
    deferred.resolve();
    await commit.promise;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    traces.push({clear, probed, events, retained: target.querySelector('button') === button});
    root.unmount();
  }
  return traces;
}

function probe(code) {
  const notice = 'function retryIfBlockedOn(unblocked) {';
  const flush = 'if (hasScheduledReplayAttempt) {';
  assert.equal(code.split(notice).length, 2);
  assert.equal(code.split(flush).length, 2);
  return code.replace(notice, notice + 'window.reportNotice(unblocked, queuedMouse?.nativeEvent.detail || 0);')
    .replace(flush, flush + 'window.reportFlush();');
}
function verify(result, source) {
  const traces = result.map(({clear, probed, events, retained}) => {
    assert(retained);
    return [{state: {phase: 'start', clear, probed}}, {state: {phase: 'done', events}}];
  });
  const rejects = structuredClone(traces);
  const events = rejects[0][1].state.events;
  const i = events.indexOf('clone2'), j = events.indexOf('microtask');
  assert(i >= 0 && j >= 0);
  [events[i], events[j]] = [events[j], events[i]];
  rejects[1][1].state.events.push('clone1');
  checkObservations('l3/browser-host/ReplaySchedule', traces, {
    rejects, hidden: 10, configure: text => source === 'release' ? text.replace('TRUE', 'FALSE') : text,
  });
}
await runBrowser(observe, verify);
await runBrowser(observe, verify, probe);
