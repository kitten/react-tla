import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { observeFizz, projectFizz, replayFizz, verifyFizz } from './conformance.mjs';

for (const mode of ['development','production']) {
  const variant = {source:'main',mode};
  const fixture = 'abort-after-release';
  const control = await observeFizz(variant,fixture);
  const {word} = await verifyFizz('main',fixture,control);
  assert.equal(await replayFizz(fixture,word.filter(e => e.kind !== 'handoff')),false);
  console.log(`PASS fizz-omit-abort-handoff replay (${mode})`);

  const resume = 'postpone-and-continue';
  const continued = await observeFizz(variant,resume);
  const events = (await verifyFizz('main',resume,continued)).word;
  const wrong = events.map(e => e.kind === 'content' ? {...e,regions:['a']} : e);
  assert.equal(await replayFizz(resume,wrong),false);
  const bytes = continued.observation.map(([kind,arg]) =>
    kind === 'bytes' ? [kind,arg.replace('$RC("B:0","S:0")','$RC("B:0","S:9")')] : [kind,arg]);
  assert.throws(() => projectFizz(resume,bytes),/no matching preceding content/);
  console.log(`PASS fizz-misaddress-continuation replay and wire controls (${mode})`);

  for (const source of ['main','release']) {
    const blocked = 'blocked-abort-ready';
    const runBlocked = await observeFizz({source,mode},blocked);
    const {word: beforeShell} = await verifyFizz(source,blocked,runBlocked);
    assert.deepEqual(beforeShell.map(e => [e.kind,...e.regions]),[['available','a'],['abort'],['failure']]);
    const announced = beforeShell.map(e => e.kind === 'abort' ? {...e,regions:['a']} : e);
    assert.equal(await replayFizz(blocked,announced),false);
    const late = source === 'main' ? word
      : (await verifyFizz(source,fixture,await observeFizz({source,mode},fixture))).word;
    assert.deepEqual(late.map(e => [e.kind,...e.regions]),[
      ['opening','a','b'],['available','b'],['content','b'],['abort'],['handoff','a'],['end'],
    ]);
    for (const [id,expected] of [
      ['abort-before-retry', [['opening','a','b'],['available','b'],['abort','b'],['handoff','a'],['handoff','b'],['end']]],
      ['pause-before-retry', [['available','b'],['pause','b'],['opening','b'],['saved','b'],['continue'],['content','b'],['end']]],
    ]) {
      const run = await observeFizz({source,mode},id);
      const {word: early} = await verifyFizz(source,id,run);
      assert.deepEqual(early.map(e => [e.kind,...e.regions]),expected);
      const lost = early.map(e => e.kind === 'abort' || e.kind === 'pause' ? {...e,regions:[]} : e);
      assert.equal(await replayFizz(id,lost),false);
    }
    const stale = late.map(e => e.kind === 'abort' ? {...e,regions:['b']} : e);
    assert.equal(await replayFizz(fixture,stale),false);
    console.log(`PASS fizz-fulfilled-before-retry abort and pause (${source}, ${mode})`);
    const observed = source === 'main' ? continued : await observeFizz({source,mode},resume);
    if (source === 'release') await verifyFizz(source,resume,observed);
    for (const id of [resume, 'reverse-release']) {
      const run = id === resume ? observed : await observeFizz({source,mode},id);
      const observation = structuredClone(run.observation);
      const shell = observation.find(([kind]) => kind === 'bytes');
      const output = observation.find(([kind,bytes]) => kind === 'bytes' && bytes.startsWith('<div'));
      const [payload] = output[1].match(/^.*?<\/div>/);
      output[1] = output[1].slice(payload.length);
      shell[1] += payload;
      await assert.rejects(verifyFizz(source,id,{...run,observation}),/before region availability/);
    }
    const saved = structuredClone(observed.observation);
    saved.splice(saved.findIndex(([kind]) => kind === 'continue'),0,['bytes','<script>$RB=[]</script>']);
    assert.throws(() => projectFizz(resume,saved),/between prelude end and continuation/);
    const synthetic = [['all-ready'],['opening'],['end',null]];
    assert.throws(() => projectFizz('inline',synthetic),/observed bytes or prelude end/);
    const failed = [['abort'],['error','fixture stop'],['bytes','<script>$RB=[]</script>'],['failure','fixture stop']];
    assert.throws(() => projectFizz('abort-opening',failed),/before the opening/);
    const publication = '$RC("B:0","S:0")';
    const prepend = statement => {
      let insertions = 0;
      const observation = observed.observation.map(([kind,arg]) =>
        kind === 'bytes' ? [kind,arg.replaceAll(publication, () => {
          insertions++;
          return statement + publication;
        })] : [kind,arg]);
      assert.equal(insertions,1,'Expected exactly one continuation publication to mutate');
      return observation;
    };
    await assert.rejects(verifyFizz(source,resume,{...observed,observation:prepend('$RC("B:0","S:9");')}),
      /no matching preceding content/);
    console.log(`PASS fizz-extra-misaddress-continuation wire control (${source}, ${mode})`);

    const malformed = prepend('$RC=function(,){};');
    await assert.rejects(verifyFizz(source,resume,{...observed,observation:malformed}),SyntaxError);
    assert.throws(() => projectFizz(resume,malformed),SyntaxError);
    console.log(`PASS fizz-malformed-helper-then-valid wire control (${source}, ${mode})`);
  }

  if (process.argv[2]) {
    const mutant = resolve(process.argv[2],`react-dom-server.node.${mode}.js`);
    const broken = await observeFizz(variant,fixture,mutant);
    assert.deepEqual(broken.calls,control.calls,'The writer was still called in the planted build');
    await assert.rejects(verifyFizz('main',fixture,broken),/word rejected by the public contract/);
    console.log(`PASS fizz-omit-abort-handoff pinned React build (${mode})`);
  }
}
