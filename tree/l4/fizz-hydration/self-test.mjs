import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { observePair, replayPair, verifyPair } from './conformance.mjs';

const scratch = mkdtempSync(join(tmpdir(),'rtla-pair-mutant-'));
try {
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

    // Plant a seam fault in the pinned server bundle's emitted browser
    // runtime. It reveals the right nodes but labels them client-only.
    const name = `react-dom-server.node.${mode}.js`;
    const original = readFileSync(new URL(`../../../.react/source/build/node_modules/react-dom/cjs/${name}`,import.meta.url),'utf8');
    const find = 'g.data="$";g._reactRetry';
    assert.equal(original.split(find).length,2);
    const changed = join(scratch,name);
    writeFileSync(changed,original.replace(find,() => 'g.data="$!";g._reactRetry'));
    const broken = await observePair(variant,fixture,changed);
    assert.deepEqual(broken.writers,control.writers,'Pinned server writers must still publish');
    assert.equal(broken.snapshots[1].latePublished,true,'The server node must still reach the boundary');
    assert.equal(broken.snapshots[1].lateRetained,false,'Expected unnecessary replacement of streamed content');
    assert.equal(await replayPair(fixture,broken.word),false);
    await assert.rejects(verifyPair('main',fixture,broken),/Settled pairing snapshot/);
    console.log(`PASS pairing-published-content-marked-client-only pinned React build (${mode})`);
  }
} finally {
  rmSync(scratch,{recursive:true,force:true});
}
