// @ref LLP 0451#r-383
// Internal evidence inventory only. No entry here grants a consumer a joint premise.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, realpathSync} from 'node:fs';
import {basename, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkedFiles} from './evidence.mjs';
import {moduleImports, moduleIndex, moduleLibraries, readConfig} from './specs.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const profiles = [
  ['l1/suspense-transitions/StoreTransitionTicket', 'l0/suspense/observe-attempts',
    'Start Write Notify Read Suspend Settle Review Discard RetryBlocking Seal Publish Refresh',
    'registered samples, finite blockers, explicit settlement and retry'],
  ['l2/reconciler/CommitTicket', 'l2/reconciler/observe-ticket',
    'Start Resume Begin Mutate Layout Passive Replay Paint',
    'one retained chain, one slot per phase, explicit service, paint supplied'],
  ['l0/external-store/HydrationOwnership', 'l0/external-store/hydration-ownership',
    'Emit Read Recover Subscribe Refresh Dispatch Unmount',
    'one region, isolated requests, transferred reading and explicit disposal'],
  ['l0/external-store/StoreAttempts', 'l0/external-store/attempts',
    'Track Inspect Resolve Listen Refresh Deliver Retry Unmount',
    'declared selector, equality, delivery and explicit disposal'],
  ['l2/reconciler/LifetimeHistory', 'l2/reconciler/observe-history',
    'Next', 'normalized topology, stable IDs, explicit cache and edition policy'],
  ['l1/concurrent-updates/QueueSearch', 'l0/transitions/observe-action-queue',
    'Host Clock Network', 'one queue, bounded arrivals, fair host, clock and network turns'],
];

export function groupEvidence() {
  const tree = join(root,'tree');
  const index = moduleIndex(tree);
  const ledger = readFileSync(join(root,'conformance/library-contracts-bound-evidence.ndjson'),'utf8')
    .trim().split('\n').map(line => JSON.parse(line));
  return profiles.map(([path, observer, actions, premises]) => {
    const tla = join(tree, path + '.tla');
    const libraries = moduleLibraries(tree,index,tla);
    const file = 'tree/' + observer + '.mjs';
    const source = readFileSync(tla,'utf8');
    for (const action of actions.split(' ')) assert.match(source, new RegExp('^' + action + '\\b','m'));
    const checks = ['.cfg','.alt.cfg'].map(suffix => {
      const cfg = 'tree/' + path + suffix;
      const parsed = readConfig(readFileSync(join(root,cfg),'utf8'));
      const run = ledger.findLast(row => row.cfg === cfg);
      assert.equal(run?.verdict,'pass',cfg);
      const files = checkedFiles(tla, cfg, root, libraries, moduleImports);
      assert.ok(files?.sources[basename(tla)]);
      return {files, projections:Object.fromEntries(parsed.properties), directives:parsed.rest, run};
    });
    return {version:1, scope:'internal', module:basename(path), actions:actions.split(' '), premises,
      observer:file, observerDigest:createHash('sha256').update(readFileSync(join(root,file))).digest('hex'),
      components:Object.keys(checks[0].files.sources).filter(name => name !== basename(tla)), checks};
  });
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(JSON.stringify(groupEvidence(),null,2));
}
