import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {compileFunction} from 'node:vm';

export function loadInspector(react) {
  const checkout = new URL('../../../.react/source/', import.meta.url);
  const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
  const requireReact = createRequire(new URL('package.json', checkout));
  const {transformFromAstSync} = requireReact('@babel/core');
  const {parse} = requireReact('hermes-parser');
  function load(name) {
    if (name === 'react') return react;
    if (name === 'error-stack-parser') return requireReact(name);
    const path = 'packages/' + name + '.js';
    const source = execFileSync('git', ['show', pin + ':' + path], {cwd: checkout, encoding: 'utf8'});
    const {code} = transformFromAstSync(parse(source, {babel: true}), source, {
      babelrc: false,
      configFile: false,
      plugins: [requireReact('@babel/plugin-transform-flow-strip-types'), requireReact('@babel/plugin-transform-modules-commonjs')],
    });
    const exports = {};
    compileFunction(code, ['exports', 'require', '__DEV__'], {filename: path})(exports, load, process.env.NODE_ENV === 'development');
    return exports;
  }
  return load('react-debug-tools/src/ReactDebugHooks');
}
