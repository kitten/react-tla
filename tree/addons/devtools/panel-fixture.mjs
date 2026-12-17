import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { compileFunction } from 'node:vm';
import { fromBuild, compileInMemory, verifyDevToolsSource } from './backend-fixture.mjs';
export async function panelFixture(
  extra,
  html = '<div id="panel"></div><iframe></iframe>',
  backendOnly = false
) {
  const source = verifyDevToolsSource('react-devtools-inline', ...extra);
  const context = resolve(source, 'packages/react-devtools-inline');
  const load = createRequire(resolve(context, 'package.json'));
  const config = load('./webpack.config.js');
  delete config.entry.hookNames;
  if (backendOnly) delete config.entry.frontend;
  delete config.externals['react-is'];
  config.resolve.alias['react-is'] = resolve(source, 'packages/react-is');
  config.resolve.alias['react-debug-tools'] = resolve(source, 'packages/react-debug-tools');
  const fs = await compileInMemory(load, load('webpack')({ ...config, context, devtool: false }));
  const { JSDOM, VirtualConsole } = createRequire(new URL('../../../harness/package.json', import.meta.url))(
    'jsdom'
  );
  // jsdom cannot parse the nested inspector styles. This is a lifecycle
  // fixture, with inert layout and theme observers.
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (e) => {
    if (e.message !== 'Could not parse CSS stylesheet') throw e;
  });
  const dom = new JSDOM(html, {
    virtualConsole,
    url: 'https://test.invalid/',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  for (const key of [
    'window',
    'document',
    'HTMLElement',
    'Element',
    'Node',
    'MutationObserver',
    'localStorage',
    'sessionStorage',
    'getComputedStyle',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'Event',
    'MouseEvent',
  ])
    globalThis[key] = window[key];
  globalThis.ResizeObserver = window.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
  window.matchMedia = () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  const target = document.querySelector('iframe').contentWindow;
  function entry(name) {
    const mod = { exports: {} };
    compileFunction(fs.readFileSync(resolve(config.output.path, name + '.js'), 'utf8'), [
      'module',
      'exports',
      'require',
    ])(mod, mod.exports, fromBuild);
    return mod.exports;
  }
  return { entry, dom, window, target, source, load };
}

export function walls() {
  const listeners = [new Set(), new Set()];
  const history = [];
  function wall(n) {
    return {
      listen(fn) {
        listeners[n].add(fn);
        return () => listeners[n].delete(fn);
      },
      send(event, payload) {
        history.push([n, event, payload]);
        for (const fn of listeners[1 - n]) fn({ event, payload });
      },
    };
  }
  return { listeners, history, wall };
}
