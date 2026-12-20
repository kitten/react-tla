import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {realpathSync} from 'node:fs';
import {assertDOMStamps, domHostRequires} from '../../../kit/host-replay.mjs';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';

const reactTools = createRequire(new URL('../../../.react/source/package.json', import.meta.url));
const {chromium} = reactTools('playwright');
const {buildSync} = reactTools('esbuild');

function bundle(source, mode) {
  const {require: load} = domHostRequires(source);
  if (source === 'main') {
    assertPinnedReactHead();
    assertDOMStamps();
  } else {
    for (const pkg of ['react', 'react-dom']) assert.equal(load(pkg + '/package.json').version, '19.3.1');
  }
  const entries = ['react', 'react-dom', 'react-dom/client'].map(pkg => realpathSync(load.resolve(pkg)));
  const [react, dom, client] = entries.map(file => JSON.stringify(file));
  assert.equal(createRequire(entries[2]).resolve('react'), entries[0]);
  const output = buildSync({
    stdin: {contents: `window.React = require(${react}); window.DOM = require(${dom});
      window.Client = require(${client});`, resolveDir: process.cwd()},
    define: {'process.env.NODE_ENV': JSON.stringify(mode)}, bundle: true, write: false,
    platform: 'browser', metafile: true,
  });
  const inputs = Object.keys(output.metafile.inputs);
  for (const name of ['react', 'react-dom', 'react-dom-client']) {
    assert(inputs.some(file => file.endsWith('/cjs/' + name + '.' + mode + '.js')));
  }
  return output.outputFiles[0].text;
}

export async function runBrowser(observe, verify, probe) {
  const browser = await chromium.launch({executablePath: process.env.REACT_TLA_CHROMIUM});
  try {
    for (const source of probe ? ['main'] : ['main', 'release']) {
      for (const mode of ['development', 'production']) {
        const page = await browser.newPage({viewport: {width: 800, height: 600}});
        const errors = [];
        page.on('pageerror', error => errors.push(error));
        try {
          await page.setContent('<!doctype html><main></main><aside></aside>');
          const code = bundle(source, mode);
          await page.addScriptTag({content: probe ? probe(code) : code});
          const result = await page.evaluate(observe, {source, mode, probed: !!probe});
          assert.deepEqual(errors, []);
          verify(result, source, mode);
          console.log(JSON.stringify({browser: browser.version(), source, mode, result}));
        } finally { await page.close(); }
      }
    }
  } finally { await browser.close(); }
}
