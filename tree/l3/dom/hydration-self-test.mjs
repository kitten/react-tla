import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { gradeHydration, observeHydration, publicWord, replayDOM, replayPublic } from './hydration-conformance.mjs';

const development = {source:'main',mode:'development',hostMode:'mutation'};
const selective = await observeHydration(development,'selective');
const recovery = await observeHydration(development,'boundary');

function plant(find, replacement) {
  return source => {
    assert.equal(source.split(find).length,2);
    return source.replace(find, () => replacement);
  };
}

assert.ok(await replayDOM(selective));
assert.equal(await replayDOM(selective, plant('ELSE EndIndex(tree,i+1,parent,depth-1)', 'ELSE i')), false);
console.log('PASS hydration-skip-stops-at-inner-end');

const early = structuredClone(selective);
const commitAt = early.calls.findIndex(a => a.op === 'commitHydratedSuspenseInstance');
const [finish] = early.calls.splice(commitAt,1);
const prepareAt = early.calls.findLastIndex((a,i) => i < commitAt && a.op === 'prepareForCommit');
early.calls.splice(prepareAt,0,finish);
assert.equal(await replayDOM(early),false);
console.log('PASS hydration-unblocks-before-mutation');

assert.ok(await replayDOM(recovery));
const missingClear = {...recovery,calls:recovery.calls.filter(a => a.op !== 'clearSuspenseBoundaryFromContainer')};
assert.equal(await replayDOM(missingClear),false);
console.log('PASS hydration-recovery-omits-boundary-clear');

const publicRecovery = publicWord('boundary', recovery);
assert.ok(await replayPublic(publicRecovery));
assert.equal(await replayPublic(publicRecovery,
  plant('!.published = [visible |-> next, ready |-> ready]','!.published = s.published')), false);
console.log('PASS hydration-replay-publishes-stale-frame');

const [mutantDirectory] = process.argv.slice(2);
assert.ok(mutantDirectory,'Pass the output directory from scripts/build-dom.sh reject-matching-hydration-text');
for (const mode of ['development','production']) {
  const variant = {...development,mode};
  assert.equal((await gradeHydration(variant,['match']))[0].status,'PASS');
  const [broken] = await gradeHydration(variant,['match'],
    resolve(mutantDirectory,`react-dom-client.${mode}.js`));
  assert.equal(broken.status,'FAIL');
  assert.match(broken.finding,/1 !== 0/);
  console.log('PASS reject-matching-hydration-text ' + mode);
}
