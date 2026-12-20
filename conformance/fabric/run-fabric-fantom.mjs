import {execFileSync, spawnSync} from 'node:child_process';
import {cpSync, lstatSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {isAbsolute, join, relative, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {replayFabricTrace} from './replay-fabric-trace.mjs';

const [sourcePath, reactSourcePath] = process.argv.slice(2);
if (!sourcePath || !reactSourcePath) {
  throw new Error('Usage: node conformance/fabric/run-fabric-fantom.mjs <disposable RN checkout in TMPDIR> <built React checkout>');
}
const source = realpathSync(sourcePath);
const reactSource = realpathSync(reactSourcePath);
const relativeSource = relative(realpathSync(tmpdir()), source);
if (!relativeSource || relativeSource.startsWith('..' + sep) || isAbsolute(relativeSource)) {
  throw new Error('Fantom replay needs a disposable React Native checkout under TMPDIR.');
}
const pin = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8').trim();
const head = cwd => execFileSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8'}).trim();
if (head(source) !== pin('react-native.sha') || head(reactSource) !== pin('react.sha')) {
  throw new Error('React Native or React source does not match the recorded pin.');
}
execFileSync('git', ['diff', '--quiet', 'HEAD'], {cwd: source});
const buildPin = readFileSync(join(reactSource, '../fabric.sha'), 'utf8').trim();
if (buildPin !== pin('react.sha')) throw new Error('Run pnpm build fabric at the React pin.');


const renderer = 'packages/react-native/Libraries/Renderer/implementations';
const restore = [];
function replace(path, install) {
  const file = join(source, path);
  let backup;
  try {
    lstatSync(file);
    backup = file + '.rtla-original';
    try {
      lstatSync(backup);
      throw new Error('Previous replay backup exists at ' + backup);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    renameSync(file, backup);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  restore.push(() => {
    rmSync(file, {force: true, recursive: true});
    if (backup) renameSync(backup, file);
  });
  install(file);
}

try {
  replace('node_modules/react', path => cpSync(
    join(reactSource, 'build/node_modules/react'), path, {recursive: true},
  ));
  for (const flavor of ['dev', 'prod']) {
    const name = `ReactFabric-${flavor}.js`;
    const original = readFileSync(join(reactSource, 'build/react-native/implementations', name), 'utf8');
    const edge = ': resolveUpdatePriority();';
    if (original.split(edge).length !== 2) throw new Error(`Expected one ordinary lane edge in ${name}`);
    const publication = 'completeRoot$1 = reactPrivateInterface.fabricUIManager.completeRoot,';
    if (original.split(publication).length !== 2) throw new Error(`Expected one publication binding in ${name}`);
    const instrumented = original
      .replace(edge, ': ((lane) => { global.__RTLA_FABRIC_LANE__?.(lane); return lane; })(resolveUpdatePriority());')
      .replace(publication, `completeRoot$1 = (surface, children) => {
        global.__RTLA_FABRIC_PUBLICATION__?.(surface);
        return reactPrivateInterface.fabricUIManager.completeRoot(surface, children);
      },`);
    replace(join(renderer, name), path => writeFileSync(path, instrumented));
  }
  const fixture = fileURLToPath(new URL('../../harness/fabric/fabric-surface-itest.js', import.meta.url));
  const metroConfig = 'private/react-native-fantom/config/metro.config.js';
  const metroSource = readFileSync(join(source, metroConfig), 'utf8');
  replace(metroConfig, path => writeFileSync(path,
    metroSource + '\nmodule.exports.resolver.useWatchman = false;\nmodule.exports.maxWorkers = 2;\n'));
  // Crawl after Fantom writes its test entry. A live watcher can miss that
  // entry in a temporary checkout on a host without Watchman.
  const bundlingFile = 'private/react-native-fantom/runner/bundling.js';
  const bundling = readFileSync(join(source, bundlingFile), 'utf8');
  const bundleStart = '  const bundleURL = getBundleURL(options);';
  if (bundling.split(bundleStart).length !== 2) throw new Error('Fantom bundle seam changed.');
  const bundleEnd = bundling.indexOf('\n}', bundling.indexOf(bundleStart));
  if (bundleEnd < 0) throw new Error('Fantom bundle seam has no close.');
  replace(bundlingFile, path => writeFileSync(path,
    bundling.slice(0, bundling.indexOf(bundleStart)) + `
  const Metro = require('metro');
  const config = await Metro.loadConfig({
    config: path.resolve(__dirname, '../config/metro.config.js'),
  });
  const {out, ...params} = options;
  await Metro.runBuild(config, {...params, bundleOut: out, sourceMapOut: out.replace(/\\.js$/, '.map')});
`.trimEnd() + bundling.slice(bundleEnd).replace(
    '  const sourceMapResult = await fetch(getSourceMapURL(options));',
    '  if (fs.existsSync(options.out)) return;\n  const sourceMapResult = await fetch(getSourceMapURL(options));',
  )));
  const pattern = 'FabricSurface-itest';
  const destination = 'packages/react-native/src/private/renderer/core/__tests__';
  replace(join(destination, pattern + '.js'), path => cpSync(fixture, path));
  const result = spawnSync('corepack', ['yarn', 'fantom', pattern, '--runInBand'], {
    cwd: source, encoding: 'utf8', env: {...process.env, PWD: source}, timeout: 300_000,
  });
  process.stdout.write(result.stdout ?? '');
  process.stderr.write(result.stderr ?? '');
  if (result.error) throw result.error;
  if (result.status === 0) await replayFabricTrace(result.stdout);
  process.exitCode = result.status ?? 1;
} finally {
  for (const undo of restore.reverse()) undo();
}
