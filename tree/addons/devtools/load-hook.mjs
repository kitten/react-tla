import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
const checkout = new URL('../../../.react/source/', import.meta.url);
const requireReact = createRequire(new URL('package.json', checkout));
const { transformFromAstSync } = requireReact('@babel/core');
const pin = readFileSync(new URL('../../../react.sha', import.meta.url), 'utf8').trim();
const source = execFileSync('git', ['show', `${pin}:packages/react-devtools-shared/src/hook.js`], {
  cwd: checkout,
  encoding: 'utf8',
});
const { parse } = requireReact('hermes-parser');
const ast = parse(source, { babel: true });
const { code } = transformFromAstSync(ast, source, {
  babelrc: false,
  configFile: false,
  plugins: [
    requireReact('@babel/plugin-transform-flow-strip-types'),
    requireReact('@babel/plugin-transform-modules-commonjs'),
  ],
});

export function loadHook(mode, attach) {
  const exports = {};
  runInNewContext(code, {
    __DEV__: mode === 'development',
    exports,
    console,
    require(name) {
      if (name === './attachRenderer') return attach;
      // Formatting imports are present but settings are pending in this profile.
      if (name === 'react-devtools-shared/src/constants') return {};
      if (name.startsWith('react-devtools-shared/src/backend/utils/format')) {
        return () => assert.fail('console formatting is outside this replay');
      }
      throw new Error(`Unexpected hook import: ${name}`);
    },
  });
  return exports.installHook;
}
