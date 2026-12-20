import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {join, resolve} from 'node:path';
import {readFileSync} from 'node:fs';
import {compileFunction} from 'node:vm';
import {assertPinnedReactHead} from '../../../src/models/replay/check-observations.mjs';

// The targeted build omits reflection and both FB DOM entries. Bundle
// these source entries in memory with the checkout's own Flow tooling.
export async function sourceEntry(entry, mode, modern = false, external = {}) {
  assertPinnedReactHead();
  const cwd = fileURLToPath(new URL('../../../.react/source/', import.meta.url));
  const tools = createRequire(join(cwd, 'package.json'));
  const load = createRequire(join(cwd, 'build/node_modules/react/package.json'));
  const {build} = tools('esbuild');
  const strip = tools('flow-remove-types');
  const packages = join(cwd, 'packages');
  const fb = entry.startsWith('react-dom/');
  const fabric = entry === 'react-native-renderer/fabric';
  const host = fabric ? 'fabric' : entry === 'react-art/index' ? 'art' : 'dom';
  const aliases = new Map([
    ['react-reconciler/src/ReactFiberConfig', 'react-reconciler/src/forks/ReactFiberConfig.' + host],
    ['shared/ReactDOMSharedInternals', 'react-dom/src/ReactDOMSharedInternalsFB'],
    ['ReactFeatureFlags', 'shared/forks/ReactFeatureFlags.www-dynamic'],
  ]);
  if (fb) aliases.set('shared/ReactFeatureFlags', 'shared/forks/ReactFeatureFlags.www');
  if (fabric) aliases.set('shared/ReactFeatureFlags', 'shared/forks/ReactFeatureFlags.native-oss');
  const flags = {__DEV__: mode === 'development', __EXPERIMENTAL__: modern,
    __PROFILE__: false, __VARIANT__: false};
  const files = [];
  const {outputFiles} = await build({
    entryPoints: [entry], bundle: true, platform: 'node', format: 'cjs', write: false,
    define: Object.fromEntries(Object.entries(flags).map(([k, v]) => [k, String(v)])),
    plugins: [{name: 'pin', setup(builder) {
      builder.onResolve({filter: /.*/}, ({path, resolveDir}) => {
        if (Object.hasOwn(external, path) || ['react', 'scheduler', 'ReactFiberErrorDialog'].includes(path)) {
          return {path, external: true};
        }
        const base = path.startsWith('.') ? resolve(resolveDir, path) : join(packages, path);
        const name = base.slice(packages.length + 1);
        const file = aliases.get(name) ?? name;
        return {path: join(packages, file + '.js')};
      });
      builder.onLoad({filter: /\.js$/}, ({path}) => {
        assert(path.startsWith(packages + '/'));
        const relative = path.slice(cwd.length + 1);
        if (relative === 'packages/shared/ReactFeatureFlags.js') {
          const text = execFileSync('git', ['show', 'HEAD:' + relative], {cwd, encoding: 'utf8'});
          return {contents: strip(text, {all: true}).toString(), loader: 'jsx'};
        }
        files.push(relative);
        return {contents: strip(readFileSync(path, 'utf8'), {all: true}).toString(), loader: 'jsx'};
      });
    }}],
  });
  execFileSync('git', ['diff', '--quiet', 'HEAD', '--', ...files], {cwd});
  const module = {exports: {}};
  const require = id => Object.hasOwn(external, id) ? external[id]
    : id === 'ReactFiberErrorDialog' ? {showErrorDialog: () => false} : load(id);
  compileFunction(outputFiles[0].text, ['module', 'exports', 'require'])(module, module.exports, require);
  return module.exports;
}
