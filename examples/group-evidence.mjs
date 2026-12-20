// @ref LLP 0451#r-383
// @ref LLP 0458#b1
import {jointGroups} from '../src/composition/joint-profiles.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, realpathSync} from 'node:fs';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkedFiles} from '../src/checker/evidence.mjs';
import {moduleImports, moduleIndex, moduleLibraries, readConfig} from '../src/checker/specs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
export function groupEvidence() {
  const tree = join(root,'tree');
  const index = moduleIndex(tree);
  const ledger = readFileSync(join(root,'conformance/library-contracts-bound-evidence.ndjson'),'utf8')
    .trim().split('\n').map(line => JSON.parse(line));
  return Object.entries(jointGroups).map(([name, {directory, observer, actions, premises}]) => {
    const path = directory + "/" + name;
    const tla = join(tree, path + '.tla');
    const libraries = moduleLibraries(tree,index,tla);
    const file = 'tree/' + observer + '.mjs';
    const source = readFileSync(tla,'utf8');
    for (const action of actions) assert.match(source, new RegExp('^' + action + '\\b','m'));
    const checks = ['.cfg','.alt.cfg'].map(suffix => {
      const cfg = 'tree/' + path + suffix;
      const parsed = readConfig(readFileSync(join(root,cfg),'utf8'));
      const run = ledger.findLast(row => row.cfg === cfg);
      assert.equal(run?.verdict,'pass',cfg);
      const files = checkedFiles(tla, cfg, root, libraries, moduleImports);
      assert.ok(files?.sources[basename(tla)]);
      return {files, projections:Object.fromEntries(parsed.properties), directives:parsed.rest, run};
    });
    return {version:2, scope:'public', module:name, actions, premises,
      observer:file, observerDigest:createHash('sha256').update(readFileSync(join(root,file))).digest('hex'),
      components:Object.keys(checks[0].files.sources).filter(name => name !== basename(tla)), checks};
  });
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(groupEvidence(),null,2));
}
