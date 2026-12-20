import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PassThrough} from 'node:stream';
import {fileURLToPath} from 'node:url';
import {assertDOMStamps, domHostRequires, installHostDOM} from '../../../kit/host-replay.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';

export function hydrationHost(source, mode) {
  assert(['main', 'release'].includes(source));
  assert(['development', 'production'].includes(mode));
  assert.equal(process.env.NODE_ENV, mode);
  const {published, require: load} = domHostRequires(source);
  const project = new URL('../../../', import.meta.url);
  if (source === 'main') {
    assertPinnedReactHead();
    assertDOMStamps();
    const stamp = file => readFileSync(new URL(file, project), 'utf8').trim();
    assert.equal(stamp('.react/fizz.sha'), stamp('react.sha'));
  } else {
    for (const pkg of ['react', 'react-dom']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
  }
  const window = installHostDOM(published, '<main></main>');
  const {createElement: h, useMemo, useSyncExternalStore, useLayoutEffect} = load('react');
  const {hydrateRoot} = load('react-dom/client');
  const {flushSync} = load('react-dom');
  const {renderToPipeableStream} = source === 'main'
    ? load(fileURLToPath(new URL(`.react/source/build/node_modules/react-dom/cjs/react-dom-server.node.${mode}.js`, project)))
    : load('react-dom/server');

  function render(element) {
    return new Promise((resolve, reject) => {
      const sink = new PassThrough();
      let html = '';
      const errors = [];
      sink.setEncoding('utf8').on('data', chunk => { html += chunk; })
        .on('end', () => resolve({html, errors})).on('error', reject);
      const stream = renderToPipeableStream(element, {
        onShellReady() { stream.pipe(sink); },
        onError(error) { errors.push(error); },
        onShellError(error) { resolve({error, errors}); },
      });
    });
  }
  return {window, project, render, h, useMemo, useSyncExternalStore, useLayoutEffect, hydrateRoot, flushSync};
}
