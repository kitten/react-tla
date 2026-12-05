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

  if (process.argv[2]) {
    const mutant = resolve(process.argv[2],`react-dom-server.node.${mode}.js`);
    const broken = await observeFizz(variant,fixture,mutant);
    assert.deepEqual(broken.calls,control.calls,'The writer was still called in the planted build');
    await assert.rejects(verifyFizz('main',fixture,broken),/word rejected by the public contract/);
    console.log(`PASS fizz-omit-abort-handoff pinned React build (${mode})`);
  }
}
