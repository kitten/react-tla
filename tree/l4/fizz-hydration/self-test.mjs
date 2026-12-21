import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { observePair, replayPair, verifyPair } from './conformance.mjs';
import { projectPair } from './wire.mjs';
import { withScratch } from '../../../kit/host-replay.mjs';

await withScratch('rtla-pair-mutant-', async scratch => {
  for (const mode of ['development','production']) {
    const variant = {source:'main',mode};
    const fixture = 'live-selective';
    const control = await observePair(variant,fixture);
    await verifyPair('main',fixture,control);
    assert.equal(await replayPair(fixture,control.word.slice(0,-1)),false);
    const receives = control.word.filter(a => a.side === 'receive');
    assert.equal(receives.length,2);
    assert.equal(await replayPair(fixture,control.word.filter(a => a !== receives[1])),false);
    console.log(`PASS pairing-truncate-delivery and pairing-drop-client-receipt (${mode})`);

    for (const source of ['main','release']) {
      const resume = 'resumed-selective';
      const observed = await observePair({source,mode},resume);
      await verifyPair(source,resume,observed);
      const live = source === 'main' ? control : await observePair({source,mode},fixture);
      assert.equal(await replayPair(resume,live.word),true);
      await assert.rejects(verifyPair(source,resume,live),/Paired word disagrees/);
      const noSelection = live.word.filter(e => e.kind !== 'select');
      assert.equal(await replayPair(fixture,noSelection),true);
      await assert.rejects(verifyPair(source,fixture,{...live,word:noSelection}),/late selection/);
      for (const kind of ['saved','end']) {
        const extra = [...observed.word];
        const index = extra.findIndex(e => e.side === 'server' && e.kind === kind);
        assert.ok(index >= 0);
        extra.splice(index + 1,0,{side:'wire',bytes:'<script>$RB=[]</script>'});
        assert.throws(() => projectPair(extra),/outside the writable stream phase/);
      }
      const publication = '$RC("B:0","S:0")';
      let insertions = 0;
      const word = observed.word.map(event => event.side !== 'wire' ? event : {
        ...event,bytes:event.bytes.replaceAll(publication,() => {
          insertions++;
          return '$RC("B:0","S:9");' + publication;
        }),
      });
      assert.equal(insertions,1,'Expected one continuation publication to mutate');
      const wrongAddress = /Publication has no matching preceding content/;
      assert.throws(() => projectPair(word),wrongAddress);
      await assert.rejects(replayPair(resume,word),wrongAddress);
      await assert.rejects(verifyPair(source,resume,{...observed,word}),wrongAddress);
      console.log(`PASS pairing-extra-misaddress-continuation (${source}, ${mode})`);

      const abort = 'aborted-recovery';
      const handedOff = await observePair({source,mode},abort);
      await verifyPair(source,abort,handedOff);
      assert.equal(await replayPair(fixture,handedOff.word),true);
      // The same handoff bytes can follow a fulfilled input if the retry
      // was still pending. Only replacement is eligible after receipt.
      const pending = handedOff.word.flatMap(event => event.side === 'server' && event.kind === 'abort'
        ? [{...event,kind:'available',regions:['late']},{...event,regions:['late']}] : [event]);
      assert.equal(await replayPair(abort,pending),true);
      assert.equal(await replayPair(abort,pending.map(event => event.kind === 'replace'
        ? {...event,kind:'reuse'} : event)),false);
      assert.equal(await replayPair(abort,pending.map(event => event.kind === 'abort'
        ? {...event,regions:[]} : event)),false);
      await assert.rejects(verifyPair(source,fixture,{...live,word:handedOff.word}),/Paired word disagrees/);
      const duplicate = handedOff.word.map(event => event.side !== 'wire' || !event.bytes.includes('$RX("B:0","paired-stop"') ? event : {
        ...event,bytes:event.bytes.replace(/<\/script>$/,
          ';$RX("B:0","paired-stop")</script>'),
      });
      assert.equal(projectPair(duplicate).filter(e => e.kind === 'handoff').length,2);
      assert.equal(await replayPair(abort,duplicate),false);
      await assert.rejects(verifyPair(source,abort,{...handedOff,word:duplicate}),/public contract/);
      console.log(`PASS pairing-duplicate-handoff (${source}, ${mode})`);
    }

    // Plant faults in the pinned server bundle's emitted browser runtime.
    const name = `react-dom-server.node.${mode}.js`;
    const original = readFileSync(new URL(`../../../.react/source/build/node_modules/react-dom/cjs/${name}`,import.meta.url),'utf8');
    const find = 'g.data="$";g._reactRetry';
    assert.equal(original.split(find).length,2);
    const changed = join(scratch,name);
    const prefix = 'idPrefix + "B:"';
    assert.equal(original.split(prefix).length,2);
    writeFileSync(changed,original.replace(prefix,'idPrefix + "B:a"'));
    const renamed = await observePair(variant,fixture,changed);
    assert.deepEqual(renamed.writers,control.writers);
    assert.equal(await replayPair(fixture,renamed.word),true);
    await assert.rejects(verifyPair('main',fixture,renamed),/Paired boundary disagrees with the pinned writer/);
    console.log(`PASS pairing-renamed-writer-address pinned React build (${mode})`);

    // Keep the streamed node in place but leave a stale second copy after the footer.
    writeFileSync(changed,original.replace(find,() => 'f.append(c.previousSibling.cloneNode(true));' + find));
    for (const id of [fixture,'resumed-selective','streamed-mismatch']) {
      await assert.rejects(observePair(variant,id,changed),/Unexpected paired region order or count/);
    }
    console.log(`PASS pairing-duplicate-streamed-button pinned React build (${mode})`);

    // Reveal the right nodes but label them client-only.
    writeFileSync(changed,original.replace(find,() => 'g.data="$!";g._reactRetry'));
    const broken = await observePair(variant,fixture,changed);
    assert.deepEqual(broken.writers,control.writers,'Pinned server writers must still publish');
    assert.equal(broken.snapshots[1].latePublished,true,'The server node must still reach the boundary');
    assert.equal(broken.snapshots[1].lateRetained,false,'Expected unnecessary replacement of streamed content');
    assert.equal(await replayPair(fixture,broken.word),false);
    await assert.rejects(verifyPair('main',fixture,broken),/Settled pairing snapshot/);
    console.log(`PASS pairing-published-content-marked-client-only pinned React build (${mode})`);
  }
});
