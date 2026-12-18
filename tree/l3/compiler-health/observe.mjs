import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compiler, profile} from '../compiler-lint/tool.mjs';

const {render, observe, finish} = profile('l3/compiler-health/CompilerHealth');
const cli = fileURLToPath(new URL('./cli.mjs', import.meta.url));
const app = 'export default function App({x}) { return <span>{x}</span>; }';
const invalid = 'export default function Other({x}) { if(x) React.useState(0); return <b>{x}</b>; }';
// Confirm the omitted component actually produces a compiler error.
const events = [];
const plugin = compiler('./dist/index.js');
assert.throws(() => compiler('@babel/core').transformSync(invalid, {
  filename: 'Other.jsx', configFile: false, babelrc: false,
  parserOpts: {plugins: ['typescript', 'jsx']},
  plugins: [[plugin.default, {noEmit: true, compilationMode: 'infer', panicThreshold: 'critical_errors',
    logger: {logEvent(file, event) {
      if (event.kind === 'CompileError') events.push([event.detail.category, event.detail.severity]);
    }}}]],
}), /Hooks must always/);
assert.deepEqual(events, [['Hooks', 'Error']]);
const cwd = mkdtempSync(join(tmpdir(), 'react-tla-health-'));
try {
  const put = (name, source) => writeFileSync(join(cwd, name), source);
  put('App.jsx', app);
  put('Other.jsx', invalid);
  put('package.json', JSON.stringify({dependencies: {'mobx-react': '1'}}));
  put('next.config.js', 'module.exports = {reactStrictMode: true};');
  mkdirSync(join(cwd, 'tests'));
  put('tests/Extra.jsx', app);
  const html = render(app, {x: 7});
  assert.equal(render(invalid, {x: 7}), '<b>7</b>');
  for (const phase of ['project', 'selected', 'conditional']) {
    const args = phase === 'project' ? [] : ['--src', phase === 'selected' ? 'App.jsx' : 'Other.jsx'];
    const output = execFileSync(process.execPath, [cli, ...args], {
      cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: {...process.env, FORCE_COLOR: '0'},
    });
    const [summary, strict, libraries, ...found] = output.trim().split('\n');
    const [, ok, total] = summary.match(/^Successfully compiled (\d+) out of (\d+) components\.$/);
    assert(['StrictMode usage found.', 'StrictMode usage not found.'].includes(strict));
    assert.equal(libraries, found.length ? 'Found the following incompatible libraries:'
      : 'Found no usage of incompatible libraries.');
    observe(phase, {ok: Number(ok), total: Number(total), strict: strict === 'StrictMode usage found.',
      found, html}, {total: Number(total) + 1});
  }
} finally {
  rmSync(cwd, {recursive: true, force: true});
}
finish();
