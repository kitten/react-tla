import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

export const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';
export const sourceVersion = '19.3.0';
export const releaseVersion = '19.3.1';

export function loadPinnedSelector(root) {
  const read = path => readFileSync(path, 'utf8');
  const verify = (actual, expected, label) => {
    if (actual !== expected) throw new Error(`${label}: expected ${expected}, got ${actual}`);
  };
  const prepared = join(root, '.react');
  const source = join(prepared, 'source');
  const artifact = join(source, 'build/node_modules');
  const require = createRequire(join(root, 'package.json'));

  verify(read(join(root, 'react.sha')).trim(), pin, 'React pin');
  verify(execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), pin, 'React source');
  for (const stamp of ['built', 'dom', 'test-renderer']) {
    verify(read(join(prepared, `${stamp}.sha`)).trim(), pin, stamp);
  }
  for (const name of ['react', 'react-dom', 'react-test-renderer']) {
    verify(require(join(artifact, name, 'package.json')).version, sourceVersion, `built ${name} manifest`);
    verify(require(join(artifact, name)).version, sourceVersion, `built ${name} runtime`);
  }
  for (const name of ['react', 'react-dom']) {
    verify(require(`${name}/package.json`).version, releaseVersion, `release ${name} manifest`);
    verify(require(name).version, releaseVersion, `release ${name} runtime`);
  }

  const bundle = read(join(artifact, 'react-dom/cjs/react-dom-client.development.js'));
  const names = ['getHighestPriorityLanes', 'getNextLanes', 'markRootEntangled', 'getEntangledLanes'];
  const functions = names.map(name => {
    const match = bundle.match(new RegExp(`^    function ${name}\\([^\\n]*\\) \\{[\\s\\S]*?^    \\}`, 'gm'));
    if (match?.length !== 1) throw new Error(`Expected exactly one bundled ${name}`);
    return match[0];
  });
  return runInNewContext(`${functions.join('\n')}\n({${names.join(', ')}})`, {
    clz32: Math.clz32,
    console: { error(message) { throw new Error(message); } },
  });
}
