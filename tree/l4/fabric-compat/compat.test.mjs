import {execFileSync, spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';

const script = fileURLToPath(new URL('./observe.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development', 'production'])(`Fabric compatibility ${source} %s`, mode => {
    const output = execFileSync(process.execPath, [script, source, mode], {
      env: {...process.env, NODE_ENV: mode}, encoding: 'utf8',
    });
    const {traces, rejected} = JSON.parse(output);
    expect(traces).toHaveLength(1);
    expect(rejected).toBe(3);
  }, 30000);
}

// Exercise the identity checks before projecting the trace to scalar tags.
// Substitute one expression as the in-memory Fabric bundle reads its source.
function rejectsChange(file, from, to, diagnostic) {
  const patch = `
    import fs from 'node:fs';
    import {syncBuiltinESMExports} from 'node:module';
    const read = fs.readFileSync;
    fs.readFileSync = function(path, ...args) {
      const data = read(path, ...args);
      return String(path).endsWith('/' + ${JSON.stringify(file)}) && typeof data === 'string'
        ? data.replace(${JSON.stringify(from)}, ${JSON.stringify(to)}) : data;
    };
    syncBuiltinESMExports();
  `;
  const result = spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(patch), script, 'main', 'production',
  ], {env: {...process.env, NODE_ENV: 'production'}, encoding: 'utf8', timeout: 30000});
  expect(result.status).toBe(1);
  expect(result.stderr).toContain(diagnostic);
}

test('Fabric checks the public surface tag', () => {
  rejectsChange('ReactFabric.js', 'createPublicRootInstance(containerTag)', 'createPublicRootInstance(99)',
    'unexpected public surface tag');
}, 35000);

test('Fabric checks both shadow tags across cloning', () => {
  rejectsChange('ReactFiberConfigFabric.js', 'node: clone,', 'node: {...clone, tag: 42},',
    'unexpected committed shadow tag');
}, 35000);

test('a matching numeric tag cannot stand in for the mounted command target', () => {
  rejectsChange('ReactNativePublicCompat.js', 'dispatchCommand(node, command, args);',
    'dispatchCommand({tag: node.tag}, command, args);', 'command must target the mounted child');
}, 35000);

test('the unmount alias must tear down the surface beyond deregistering its root', () => {
  rejectsChange('ReactFabric.js', 'this.stopSurface(containerTag);', 'roots.delete(containerTag);',
    'unmount alias must publish an empty child set');
}, 35000);
