import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileFunction} from 'node:vm';
import {assertPinnedReactHead, checkObservations} from '../../../src/models/replay/check-observations.mjs';
import {domHostRequires} from '../../../kit/host-replay.mjs';

export const root = fileURLToPath(new URL('../../../.react/source/', import.meta.url));
export const packages = join(root, 'compiler/packages');
export const compiler = createRequire(join(packages, 'babel-plugin-react-compiler/package.json'));
const stamp = file => readFileSync(new URL('../../../' + file, import.meta.url), 'utf8').trim();
assert.equal(stamp('.react/compiler.sha'), stamp('react.sha'));
const hooks = join(root, 'packages/eslint-plugin-react-hooks');
const reactTools = createRequire(join(root, 'package.json'));

// Bundle TypeScript from the workspace. Resolve libraries relative to each
// importer so the hooks package can use React's own parser and Babel.
export async function tool(name, entry = 'src/index.ts') {
  assertPinnedReactHead();
  const cwd = name === 'eslint-plugin-react-hooks' ? hooks : join(packages, name);
  const file = join(cwd, entry);
  const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'});
  git('diff', '--quiet', 'HEAD', '--', cwd, join(packages, 'babel-plugin-react-compiler/src'));
  const {outputFiles} = await compiler('esbuild').build({
    // Snap imports Sprout, but the snapshot worker never enables evaluation.
    logOverride: name === 'snap' ? {'direct-eval': 'silent'} : {},
    entryPoints: [file], bundle: true, write: false, platform: 'node', format: 'cjs',
    define: {__PROFILE__: 'false', __DEV__: String(process.env.NODE_ENV === 'development'),
      __EXPERIMENTAL__: 'true', __VARIANT__: 'false'},
    plugins: [{name: 'workspace', setup(builder) {
      builder.onResolve({filter: /^[^./]/}, ({path, importer}) => {
        if (path === 'shared/ReactFeatureFlags') return {path, namespace: 'flags'};
        if (path === 'babel-plugin-react-compiler' || path.startsWith('babel-plugin-react-compiler/')) {
          const suffix = path.slice('babel-plugin-react-compiler'.length) || 'src';
          return builder.resolve(join(packages, 'babel-plugin-react-compiler', suffix), {resolveDir: cwd, kind: 'import-statement'});
        }
        return {path: createRequire(importer).resolve(path), external: true};
      });
      builder.onLoad({filter: /.*/, namespace: 'flags'}, () => {
        const flags = git('show', 'HEAD:packages/shared/ReactFeatureFlags.js');
        return {contents: reactTools('flow-remove-types')(flags, {all: true}).toString()};
      });
    }}],
  });
  const mod = {exports: {}};
  const run = compileFunction(outputFiles[0].text, ['require', 'module', 'exports', '__dirname', '__filename'],
    {filename: file});
  run(createRequire(file), mod, mod.exports, cwd, file);
  return mod.exports;
}

export function profile(model) {
  const [source, mode] = process.argv.slice(2);
  assert.equal(mode, process.env.NODE_ENV);
  const {require: load} = domHostRequires(source);
  if (source === 'main') assert.equal(stamp('.react/fizz-platforms.sha'), stamp('react.sha'));
  if (source === 'release') {
    for (const name of ['react', 'react-dom']) assert.equal(load(name + '/package.json').version, '19.3.1');
  }
  const traces = [];
  const rejects = [];
  function observe(phase, result, change) {
    const trace = [{state: {phase: 'start', result: []}}, {state: {phase, result}}];
    traces.push(trace);
    const bad = structuredClone(trace);
    Object.assign(bad[1].state.result, change);
    rejects.push(bad);
  }
  function render(code, props = {}) {
    const react = load('react');
    const text = compiler('esbuild').transformSync(code, {loader: 'tsx', format: 'cjs'}).code;
    const mod = {exports: {}};
    compileFunction(text, ['React', 'module', 'exports', 'require'])(react, mod, mod.exports, load);
    return load('react-dom/server').renderToStaticMarkup(react.createElement(mod.exports.default, props));
  }
  function finish() {
    checkObservations(model, traces, {rejects});
    console.log(JSON.stringify({source, mode, traces, rejected: rejects.length}));
  }
  return {observe, render, finish};
}
