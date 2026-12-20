// @vitest-environment jsdom
import {
  Activity, StrictMode, Suspense, act, createContext, createElement as h,
  memo, useContext, useEffect, useLayoutEffect, useState, useTransition,
} from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

let container;
let root;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});

afterEach(async () => {
  try {
    await act(() => root.unmount());
  } finally {
    container.remove();
    vi.unstubAllGlobals();
  }
});

function resource(value, ready = true) {
  let notify;
  const promise = new Promise(resolve => { notify = resolve; });
  return {
    value,
    read() {
      if (!ready) throw promise;
      return value;
    },
    async settle() {
      await act(() => {
        ready = true;
        notify();
        return promise;
      });
    },
  };
}

function find(id) {
  return container.querySelector('#' + id);
}

function exposed(node) {
  if (!node) return false;
  for (let ancestor = node; ancestor; ancestor = ancestor.parentElement) {
    if (ancestor.style.display === 'none') return false;
  }
  return true;
}

function boundary(Primary, initial, { activity = false, strict = false } = {}) {
  let update;
  let changeMode;
  function App() {
    const [request, setRequest] = useState(initial);
    const [mode, setMode] = useState('visible');
    const [pending, startTransition] = useTransition();
    update = (kind, next) => kind === 'transition'
      ? startTransition(() => setRequest(next))
      : flushSync(() => setRequest(next));
    changeMode = next => flushSync(() => setMode(next));
    const shell = h(Suspense, { fallback: h('span', { id: 'fallback' }, 'fallback') },
      h(Primary, request));
    return [
      h('output', { id: 'pending', key: 'pending' }, String(pending)),
      activity
        ? h(Activity, { key: 'shell', mode }, h('section', { id: 'gate' }, shell))
        : h('section', { id: 'gate', key: 'shell' }, shell),
    ];
  }
  return {
    mount: () => act(() => root.render(strict ? h(StrictMode, null, h(App)) : h(App))),
    start: (kind, next) => act(() => update(kind, next)),
    mode: next => act(() => changeMode(next)),
  };
}

function Data({ source }) {
  return h('span', { id: 'primary' }, source.read());
}

test('AS: a ready reveal can commit inside an Activity wrapper that stays hidden', async () => {
  const first = resource('one', false);
  const probe = boundary(Data, { source: first }, { activity: true });

  await probe.mount();
  expect(find('primary')).toBeNull();
  const fallback = find('fallback');
  expect(exposed(fallback)).toBe(true);

  await probe.mode('hidden');
  expect(find('fallback')).toBe(fallback);
  expect(exposed(fallback)).toBe(false);
  await first.settle();

  const primary = find('primary');
  expect(primary?.textContent).toBe('one');
  expect(find('fallback')).toBeNull();
  expect(primary.style.display).toBe('');
  expect(find('gate').style.display).toBe('none');
  expect(exposed(primary)).toBe(false);

  await probe.mode('visible');
  expect(find('primary')).toBe(primary);
  expect(exposed(primary)).toBe(true);
});

test('AV: a protected preview retains its primary, and transition completion leaves the Activity gate closed', async () => {
  const pending = resource('two', false);
  const probe = boundary(Data, { source: resource('one') }, { activity: true });

  await probe.mount();
  const primary = find('primary');
  await probe.start('transition', { source: pending });
  expect(find('pending').textContent).toBe('true');
  expect(find('primary')).toBe(primary);
  expect(primary.textContent).toBe('one');
  expect(find('fallback')).toBeNull();

  await probe.mode('hidden');
  await pending.settle();
  expect(find('pending').textContent).toBe('false');
  expect(find('primary')).toBe(primary);
  expect(primary.textContent).toBe('two');
  expect(primary.style.display).toBe('');
  expect(exposed(primary)).toBe(false);
});

test.each(['ES', 'EV'])('%s: reveal reconnects unchanged layout deps on the retained host', async pair => {
  const events = [];
  function Primary(props) {
    useLayoutEffect(() => {
      events.push('layout setup');
      return () => events.push('layout cleanup');
    }, []);
    useEffect(() => {
      events.push('passive setup');
      return () => events.push('passive cleanup');
    }, []);
    return h(Data, props);
  }

  const probe = boundary(Primary, { source: resource('one') });
  await probe.mount();
  const primary = find('primary');
  expect(events.splice(0)).toEqual(['layout setup', 'passive setup']);

  if (pair === 'EV') {
    const preview = resource('two', false);
    await probe.start('transition', { source: preview });
    expect(find('pending').textContent).toBe('true');
    expect(find('primary')).toBe(primary);
    expect(find('fallback')).toBeNull();
    expect(events).toEqual([]);
    await preview.settle();
    expect(primary.textContent).toBe('two');
    expect(events).toEqual([]);
  }

  const blocked = resource('three', false);
  await probe.start('urgent', { source: blocked });
  expect(find('primary')).toBe(primary);
  expect(exposed(primary)).toBe(false);
  expect(exposed(find('fallback'))).toBe(true);
  expect(events.splice(0)).toEqual(['layout cleanup']);

  await blocked.settle();
  expect(find('primary')).toBe(primary);
  expect(exposed(primary)).toBe(true);
  expect(primary.textContent).toBe('three');
  expect(events).toEqual(['layout setup']);
});

function strictPrimary(events) {
  return memo(function Primary({ source }) {
    events.push('render ' + source.value);
    useLayoutEffect(() => {
      events.push('layout ' + source.value);
      return () => events.push('layout cleanup ' + source.value);
    }, [source]);
    useEffect(() => {
      events.push('passive ' + source.value);
      return () => events.push('passive cleanup ' + source.value);
    }, [source]);
    return h('span', { id: 'primary' }, source.read());
  });
}

test('KS: suspended StrictMode body entries lack a visible operation and mount replay', async () => {
  const events = [];
  const blocked = resource('one', false);
  const probe = boundary(strictPrimary(events), { source: blocked }, { strict: true });
  await probe.mount();
  expect(exposed(find('fallback'))).toBe(true);
  expect(find('primary')).toBeNull();
  expect(new Set(events.splice(0))).toEqual(new Set(['render one']));

  await blocked.settle();
  expect(find('primary')?.textContent).toBe('one');
  expect(events).toEqual([
    'render one', 'render one', 'layout one', 'passive one',
    'layout cleanup one', 'passive cleanup one', 'layout one', 'passive one',
  ]);
});

test('KV: a pending preview stays visible without a StrictMode primary operation', async () => {
  const events = [];
  const blocked = resource('two', false);
  const probe = boundary(strictPrimary(events), { source: resource('one') }, { strict: true });
  await probe.mount();
  const primary = find('primary');
  events.length = 0;

  await probe.start('transition', { source: blocked });
  expect(find('pending').textContent).toBe('true');
  expect(find('primary')).toBe(primary);
  expect(primary.textContent).toBe('one');
  expect(new Set(events.splice(0))).toEqual(new Set(['render two']));

  await blocked.settle();
  expect(find('pending').textContent).toBe('false');
  expect(find('primary')).toBe(primary);
  expect(primary.textContent).toBe('two');
  expect(events).toEqual([
    'render two', 'render two', 'layout cleanup one', 'layout two',
    'passive cleanup one', 'passive two',
  ]);
});

test.each([['MS', 'urgent'], ['MV', 'transition']])(
  '%s: a failed memo render leaves the prior prop row in force', async (pair, kind) => {
    const renders = [];
    const Context = createContext('original context');
    const Memo = memo(function Memo({ label }) {
      const context = useContext(Context);
      renders.push([label, context]);
      return h('span', { id: 'memo' }, label + ' / ' + context);
    });
    function Primary({ label, context, source }) {
      return h(Context, { value: context }, h(Memo, { label }), h(Data, { source }));
    }

    const first = { label: 'original', context: 'original context', source: resource('one') };
    const probe = boundary(Primary, first);
    await probe.mount();
    const memoHost = find('memo');
    expect(renders.splice(0)).toEqual([['original', 'original context']]);

    await probe.start(kind, { ...first, label: 'attempted', source: resource('two', false) });
    expect(renders).toContainEqual(['attempted', 'original context']);
    expect(find('memo')).toBe(memoHost);
    expect(memoHost.textContent).toBe('original / original context');
    expect(exposed(memoHost)).toBe(pair === 'MV');
    expect(find('fallback') !== null).toBe(pair === 'MS');
    expect(find('pending').textContent).toBe(String(pair === 'MV'));
    renders.length = 0;

    await probe.start('urgent', first);
    expect(find('memo')).toBe(memoHost);
    expect(exposed(memoHost)).toBe(true);
    expect(renders).toEqual([]);

    await probe.start('urgent', { ...first, context: 'new context' });
    expect(find('memo')).toBe(memoHost);
    expect(renders).toEqual([['original', 'new context']]);
    expect(memoHost.textContent).toBe('original / new context');
  },
);
