import {execFileSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {posix} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = new URL('../../../', import.meta.url);
const checkout = fileURLToPath(new URL('.react/source/', root));
export const pin = readFileSync(new URL('react.sha', root), 'utf8').trim();
export const packageSource = (pkg, file) => execFileSync('git', ['show', `${pin}:packages/${pkg}/${file}`],
  {cwd: checkout, encoding: 'utf8'});
const source = file => packageSource('react', file);
const sorted = names => [...new Set(names)].sort();
const uncomment = text => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

export function sourceNames(file, pkg = 'react') {
  const stars = /\bexport\s*\*\s*from\s*['"]([^'"]+)['"]\s*;/g;
  const raw = uncomment(packageSource(pkg, file));
  const text = raw.replace(stars, '');
  const names = [...text.matchAll(/\bexport\s+(?:function|const)\s+([\w$]+)\b/g)].map(match => match[1]);
  for (const match of text.matchAll(/\bexport\s*\{([^}]+)\}/g)) {
    for (const part of match[1].split(',').map(word => word.trim()).filter(Boolean)) {
      if (!/^[\w$]+(?:\s+as\s+[\w$]+)?$/.test(part)) throw new Error(`Unknown export syntax in ${file}: ${part}`);
      names.push(part.split(/\s+as\s+/).at(-1));
    }
  }
  const remainder = text.replace(/\bexport\s*\{[^}]+\}\s*(?:from\s*['"][^'"]+['"])?\s*;?/g, '');
  if (/\bexport\b/.test(remainder.replace(/^\s*export (?:opaque )?type [^;]+;/gm, '')
    .replace(/^\s*declare export default [^;]+;/gm, '')
    .replace(/\bexport\s+(?:function|const)\s+[\w$]+\b/g, ''))) {
    throw new Error(`Unknown export declaration in ${file}`);
  }
  for (const [, target] of raw.matchAll(stars)) {
    const [sourcePackage, path] = target.startsWith('.')
      ? [pkg, posix.join(posix.dirname(file), target)]
      : [target.split('/')[0], target.split('/').slice(1).join('/')];
    names.push(...sourceNames(path.endsWith('.js') ? path : path + '.js', sourcePackage));
  }
  return sorted(names);
}

export function inventory() {
  for (const name of ['built', 'flight']) {
    const stamp = readFileSync(new URL(`.react/${name}.sha`, root), 'utf8').trim();
    if (stamp !== pin) throw new Error(`React ${name} stamp ${stamp} differs from pin ${pin}`);
  }
  const dir = realpathSync(new URL('.react/source/build/node_modules/react/', root));
  const keys = (condition, mode) => JSON.parse(execFileSync(process.execPath, [
    ...(condition ? ['--conditions=react-server'] : []), '-e',
    'const req=require("node:module").createRequire(require("node:path").join(process.argv[1],"cjs/probe.cjs"));' +
    'const entry=req.resolve("react");' +
    'if(entry!==require("node:path").join(process.argv[1],process.argv[2]))throw Error(entry);' +
    'process.stdout.write(JSON.stringify(Object.getOwnPropertyNames(req("react")).sort()));',
    dir, condition ? 'react.react-server.js' : 'index.js',
  ], {env: {...process.env, NODE_ENV: mode, NODE_OPTIONS: ''}, encoding: 'utf8'}));
  return {
    pin,
    index: sourceNames('index.js'),
    flowTypes: sorted([...source('index.js').matchAll(/^export type (\w+)/gm)].map(match => match[1])),
    clientSource: sourceNames('src/ReactClient.js'),
    serverSource: sourceNames('src/ReactServer.js'),
    experimentalServerDevelopmentSource: sourceNames('src/ReactServer.experimental.development.js'),
    experimentalServerProductionSource: sourceNames('src/ReactServer.experimental.js'),
    clientDevelopmentSource: sourceNames('index.experimental.development.js'),
    clientProductionSource: sourceNames('index.experimental.js'),
    stableDevelopmentSource: sourceNames('index.stable.development.js'),
    stableProductionSource: sourceNames('index.stable.js'),
    fallbackDevelopmentSource: sourceNames('index.development.js'),
    fbSource: sourceNames('index.fb.js'),
    fbServerSource: sourceNames('src/ReactServer.fb.js'),
    development: keys(false, 'development'),
    production: keys(false, 'production'),
    serverDevelopment: keys(true, 'development'),
    serverProduction: keys(true, 'production'),
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(inventory(), null, 2));
}
