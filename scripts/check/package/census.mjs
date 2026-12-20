import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { modelCatalogue, findModels, resolveModel, modelFixture } from '../../../src/models/catalogue.mjs';
import { moduleImports, read } from '../../../src/checker/specs.mjs';

export function verifyModelCensus(root, contents) {
  const tracked = execFileSync('git', ['ls-files', '-z', '--', '*.tla', '*.cfg'], { cwd: root, encoding: 'utf8' })
    .split('\0').filter(Boolean).sort();
  const rows = modelCatalogue();
  const paths = new Map(rows.map(row => [row.path, row]));
  const modules = new Map(rows.filter(row => row.path.endsWith('.tla')).map(row => [row.name, row]));
  assert.deepEqual([...paths.keys()].sort(), tracked);
  if (contents) {
    assert.deepEqual([...contents].filter(path => /\.(tla|cfg)$/.test(path)).sort(), tracked.map(p => 'package/' + p));
  }
  for (const row of rows) {
    const { path, aliases, profiles, llps, dependencies } = row;
    assert.equal(resolveModel(path), join(root, path));
    for (const alias of aliases) assert(findModels(alias).some(match => match.path === path), alias);
    assert(llps.length && profiles.length && paths.has(row.module), path);
    for (const cfg of profiles) {
      const target = paths.get(cfg);
      assert(target && (cfg.endsWith('.cfg') || target.fixture), cfg);
      if (row.role === 'helper') assert(target.dependencies.includes(path), path);
    }
    if (row.fixture) {
      const fixture = modelFixture(path);
      assert(Object.keys(fixture.observations).length, path);
      if (contents) assert(contents.has('package/' + fixture.path), fixture.path);
    }
    if (row.proof) {
      assert.equal(row.expected, 'inspect');
      assert.equal(row.admitted, false);
      assert.equal(row.proof.verification, 'source only');
      assert(paths.has(row.proof.adjacent));
    }
    if (path.endsWith('.cfg')) {
      if (row.role !== 'diagnostic') assert(row.properties.length, path);
      if (!['pass', 'diagnostic'].includes(row.expected)) assert(row.properties.includes(row.expected), path);
      continue;
    }
    const closure = new Set([path]);
    for (const file of closure) {
      for (const name of moduleImports(read(join(root, file)))) {
        if (modules.has(name)) closure.add(modules.get(name).path);
        else if (!['Naturals', 'Integers', 'Reals', 'Sequences', 'FiniteSets', 'Bags', 'TLC', 'TLCExt',
          'RealTime', 'Randomization', 'Json', 'IOUtils', 'Toolbox'].includes(name)) {
          assert(row.inputs.includes(name) || row.proof?.libraries.includes(name), basename(path) + ': ' + name);
        }
      }
    }
    closure.delete(path);
    assert.deepEqual([...closure].sort(), dependencies);
  }
  return rows.length;
}
