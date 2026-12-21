import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { fixtures, gradeHydration, observeHydration, publicWord, replayDOM, replayPublic, verifyHydration } from './hydration-conformance.mjs';

const development = {source:'main',mode:'development',hostMode:'mutation'};
const selective = await observeHydration(development,'selective');
const recovery = await observeHydration(development,'boundary');

function plant(find, replacement) {
  return source => {
    assert.equal(source.split(find).length,2);
    return source.replace(find, () => replacement);
  };
}

assert.ok(await replayDOM('selective',selective));
assert.equal(await replayDOM('selective',selective, plant('ELSE EndIndex(tree,i+1,parent,depth-1)', 'ELSE i')), false);
console.log('PASS hydration-skip-stops-at-inner-end');

const early = structuredClone(selective);
const commitAt = early.calls.findIndex(a => a.op === 'commitHydratedSuspenseInstance');
const [finish] = early.calls.splice(commitAt,1);
const prepareAt = early.calls.findLastIndex((a,i) => i < commitAt && a.op === 'prepareForCommit');
early.calls.splice(prepareAt,0,finish);
assert.equal(await replayDOM('selective',early),false);
console.log('PASS hydration-unblocks-before-mutation');

assert.ok(await replayDOM('boundary',recovery));
const missingClear = {...recovery,calls:recovery.calls.filter(a => a.op !== 'clearSuspenseBoundaryFromContainer')};
assert.equal(await replayDOM('boundary',missingClear),false);
console.log('PASS hydration-recovery-omits-boundary-clear');

const publicRecovery = publicWord('boundary', recovery);
assert.ok(await replayPublic(publicRecovery));
assert.equal(await replayPublic(publicRecovery,
  plant('!.published = [visible |-> next, ready |-> ready]','!.published = s.published')), false);
console.log('PASS hydration-replay-publishes-stale-frame');

async function rejectHost(name, fixture, observation) {
  assert.equal(await replayDOM(fixture,observation),false);
  await assert.rejects(verifyHydration('main',fixture,observation), /completion evidence/);
  console.log('PASS ' + name);
}

for (const mode of ['development','production']) {
  const variant = {...development,mode};
  const observed = mode === 'development' ? selective : await observeHydration(variant,'selective');
  const recovered = mode === 'development' ? recovery : await observeHydration(variant,'boundary');
  for (const op of ['clearActivityBoundaryFromContainer','clearSuspenseBoundary']) {
    const wrongClear = structuredClone(recovered);
    wrongClear.calls.find(a => a.op === 'clearSuspenseBoundaryFromContainer').op = op;
    await rejectHost('hydration-invalid-clear ' + op + ' ' + mode,'boundary',wrongClear);
  }
  const blocked = observed.calls.findIndex(a => a.op === 'snapshot' && a.arg === 'blocked');
  const interrupted = observed.calls.findLastIndex((a,i) =>
    i < blocked && a.op === 'getFirstHydratableChildWithinSuspenseInstance' && a.a === 'n2');
  assert.ok(interrupted >= 0);
  const outer = observed.calls.find(a => a.op === 'getFirstHydratableChildWithinSuspenseInstance').a;
  const skipOuter = observed.calls.findIndex((a,i) => i > 0 && i < interrupted &&
    observed.calls[i-1].op === 'hydrateSuspenseInstance' && observed.calls[i-1].a === 'n2');
  assert.ok(skipOuter > 0);
  const missingOuter = structuredClone(observed);
  missingOuter.calls = missingOuter.calls.filter(a => !(a.op === 'commitHydratedSuspenseInstance' && a.a === outer));
  await rejectHost('hydration-missing-outer-completion ' + mode,'selective',missingOuter);
  missingOuter.calls.splice(skipOuter,2);
  await rejectHost('hydration-borrows-uncommitted-inner-binding ' + mode,'selective',missingOuter);
  // Try to promote the nested marker to a top-level claim before the shell.
  const c = observed.calls;
  const promoted = {...observed,calls:[...c.slice(0,2),{...c[2],a:'n1',result:'n2'},
    ...c.slice(19,23),...c.slice(2,18),...c.slice(28)]};
  await rejectHost('hydration-promotes-nested-marker ' + mode,'selective',promoted);
  const delayedShell = structuredClone(observed);
  const shellIndex = delayedShell.calls.findIndex(a => a.op === 'snapshot' && a.arg === 'shell');
  const [shell] = delayedShell.calls.splice(shellIndex,1);
  delayedShell.calls.splice(interrupted,0,shell);
  await rejectHost('hydration-enters-before-shell-checkpoint ' + mode,'selective',delayedShell);
  const pendingCommit = structuredClone(observed);
  pendingCommit.calls.splice(57,0,...pendingCommit.calls.splice(47,1));
  await rejectHost('hydration-snapshot-before-commit ' + mode,'selective',pendingCommit);
  const prematureLayout = structuredClone(observed);
  prematureLayout.calls.splice(32,0,...prematureLayout.calls.splice(44,1));
  await rejectHost('hydration-layout-before-entry ' + mode,'selective',prematureLayout);
  const missingAttempt = structuredClone(observed);
  missingAttempt.calls.splice(interrupted,1);
  await rejectHost('hydration-omits-blocked-attempt ' + mode,'selective',missingAttempt);
  const unfinished = structuredClone(observed);
  assert.deepEqual(observed.calls.slice(interrupted+1,blocked).map(a => a.op),
    ['prepareForCommit','resetAfterCommit']);
  const [checkpoint] = unfinished.calls.splice(blocked,1);
  unfinished.calls.splice(interrupted+1,0,checkpoint);
  await rejectHost('hydration-defers-blocked-reset ' + mode,'selective',unfinished);
  const firstEntry = observed.calls.findLastIndex(a => a.op === 'getFirstHydratableChildWithinSuspenseInstance'
    && a.a === 'n2');
  assert.ok(firstEntry >= 0);
  const firstReset = observed.calls.findIndex((a,i) => i > firstEntry && a.op === 'resetAfterCommit');
  assert.ok(firstReset > firstEntry);
  assert.deepEqual(observed.calls.slice(firstReset+1,firstReset+4).map(a => [a.op,a.a,a.arg]), [
    ['layout','','first'],
    ['commitHydratedSuspenseInstance','n2',''],
    ['click','','first'],
  ]);
  const reentered = structuredClone(observed);
  reentered.calls.splice(firstReset+1,0,structuredClone(observed.calls[firstEntry]));
  await rejectHost('hydration-reenters-before-boundary-completion ' + mode,'selective',reentered);

  const firstPrepare = observed.calls.findIndex((a,i) => i > firstEntry && a.op === 'prepareForCommit');
  assert.ok(firstPrepare > firstEntry && firstPrepare < firstReset);
  const emptyCommit = structuredClone(observed);
  emptyCommit.calls.splice(firstReset+1,0,...structuredClone([
    observed.calls[firstPrepare], observed.calls[firstReset],
  ]));
  const repeated = structuredClone(emptyCommit);
  repeated.calls.splice(firstReset+3,0,...structuredClone(observed.calls.slice(firstEntry,firstReset+1)));
  await rejectHost('hydration-reenters-after-empty-commit ' + mode,'selective',repeated);
  await verifyHydration('main','selective',emptyCommit);

  const secondEntry = observed.calls.findIndex(a => a.op === 'getFirstHydratableChildWithinSuspenseInstance'
    && observed.initial.some(n => n.id === a.result && n.kind === 'button'
      && observed.initial.some(child => child.parent === n.id && child.text === 'second')));
  assert.ok(secondEntry >= 0);
  const target = observed.calls[secondEntry].a;
  const after = observed.calls.findIndex((a,i) => i > secondEntry
    && a.op === 'getNextHydratableInstanceAfterSuspenseInstance' && a.a === target);
  // Keep entry and the after-boundary lookup, but none of the intervening calls.
  assert.equal(after - secondEntry - 1,8);
  const skipped = structuredClone(observed);
  skipped.calls.splice(secondEntry+1,8);
  await rejectHost('hydration-skips-second-boundary-children ' + mode,'selective',skipped);

  const at = observed.calls.findIndex(a => a.op === 'commitHydratedSuspenseInstance' && a.a === target);
  assert.ok(at >= 0);
  const missingBoundary = structuredClone(observed);
  missingBoundary.calls.splice(at,1);
  await rejectHost('hydration-omits-boundary-completion ' + mode,'selective',missingBoundary);

  const lateBoundary = structuredClone(observed);
  const [completion] = lateBoundary.calls.splice(at,1);
  const click = lateBoundary.calls.findIndex(a => a.op === 'click' && a.arg === 'second');
  assert.ok(click >= at);
  lateBoundary.calls.splice(click+1,0,completion);
  await rejectHost('hydration-completes-after-delivery ' + mode,'selective',lateBoundary);

  const doc = await observeHydration(variant,'document');
  const wrongResume = structuredClone(doc);
  const head = wrongResume.calls.find(a => a.op === 'getFirstHydratableChildWithinSingleton' && a.arg === 'head');
  head.resume = head.result;
  wrongResume.calls.find(a => a.op === 'getNextHydratableSiblingAfterSingleton' && a.arg === 'head').result = head.resume;
  await rejectHost('hydration-restores-wrong-body-position ' + mode,'document',wrongResume);
  for (const tag of ['html','head','body']) {
    const incomplete = structuredClone(doc);
    incomplete.calls = incomplete.calls.filter(a => a.op !== 'getNextHydratableSiblingAfterSingleton' || a.arg !== tag);
    await rejectHost('hydration-omits-singleton-exit ' + tag + ' ' + mode,'document',incomplete);
  }
  for (const fixture of fixtures) {
    const run = await observeHydration(variant,fixture);
    await verifyHydration('main',fixture,run);
    for (const [index,call] of run.calls.entries()) {
      if (!call.op.startsWith('get') && call.op !== 'appendChildToContainer') continue;
      const calls = run.calls.filter((_,i) => i !== index);
      await assert.rejects(verifyHydration('main',fixture,{...run,calls}),/completion evidence|getFirstHydratableChildWithinContainer/,
        `Missing ${fixture} host call ${index} (${call.op}) was accepted`);
    }
  }
  console.log('PASS hydration-requires-lookups-and-replacement ' + mode);
  const missingRoot = await observeHydration(variant,'match');
  for (const [fixture,run,op,arg] of [
    ['match',missingRoot,'hydrateInstance','section'],
    ['match',missingRoot,'hydrateTextInstance','hello'],
    ['selective',observed,'hydrateInstance','footer'],
    ['document',await observeHydration(variant,'document'),'hydrateInstance','head'],
  ]) {
    const omitted = structuredClone(run);
    omitted.calls = omitted.calls.filter(a => a.op !== op || a.arg !== arg);
    assert.equal(omitted.calls.length,run.calls.length-1);
    await rejectHost('hydration-omits-container-binding ' + arg + ' ' + mode,fixture,omitted);
  }
  const rootAt = missingRoot.calls.findIndex(a => a.op === 'commitHydratedContainer');
  assert.ok(rootAt >= 0);
  missingRoot.calls.splice(rootAt,1);
  await rejectHost('hydration-omits-container-completion ' + mode,'match',missingRoot);

  for (const source of ['main','release']) {
    const run = await observeHydration({source,mode},'match');
    const clicked = structuredClone(run);
    clicked.snapshots[0].events.push({op:'click',name:'shell'});
    if (source === 'main') clicked.calls.splice(-1,0,{...clicked.calls.at(-2),op:'click'});
    await assert.rejects(verifyHydration(source,'match',clicked),/Incorrect settled hydration callbacks/);
    const frame = run.snapshots[0].frame;
    frame.push(...frame.splice(2,1));
    await assert.rejects(verifyHydration(source,'match',run),/Retained hydration frame changed/);
    const stale = await observeHydration({source,mode},'text');
    stale.snapshots[0].frame.at(-1)[3] = ' stale';
    await assert.rejects(verifyHydration(source,'text',stale),/Incorrect hydration recovery frame/);
    const late = await observeHydration({source,mode},'selective');
    late.snapshots[2].frame[8][3] = 'wrong second';
    await assert.rejects(verifyHydration(source,'selective',late),/Retained hydration frame changed/);
  }
  const reversed = await observeHydration({...variant,source:'release'},'selective');
  for (const {events} of reversed.snapshots) {
    const i = events.findIndex(e => e.op === 'layout' && e.name === 'second');
    if (i < 0) continue;
    assert.deepEqual(events[i+1],{op:'click',name:'second'});
    [events[i],events[i+1]] = [events[i+1],events[i]];
  }
  await assert.rejects(verifyHydration('release','selective',reversed), /Settled public observation rejected/);
  console.log('PASS hydration-public-delivery-before-layout ' + mode);
}

const [mutantDirectory] = process.argv.slice(2);
assert.ok(mutantDirectory,'Pass the output directory from pnpm build dom reject-matching-hydration-text');
for (const mode of ['development','production']) {
  const variant = {...development,mode};
  assert.equal((await gradeHydration(variant,['match']))[0].status,'PASS');
  const [broken] = await gradeHydration(variant,['match'],
    resolve(mutantDirectory,`react-dom-client.${mode}.js`));
  assert.equal(broken.status,'FAIL');
  assert.match(broken.finding,/1 !== 0/);
  console.log('PASS reject-matching-hydration-text ' + mode);
}
