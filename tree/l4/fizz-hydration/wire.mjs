import assert from 'node:assert/strict';
import { instructions } from '../fizz/instructions.mjs';

const opening = /^<main><!--\$--><button data-region="early">early:0<\/button><!--\/\$--><!--\$\?--><template id="B:([\da-f]+)"><\/template><i data-fallback="late">waiting<\/i><!--\/\$--><footer>untouched<\/footer><\/main>/;
const payload = /^<div hidden id="S:([\da-f]+)"><button data-region="late">late:0<\/button><\/div>/;
const script = /^<script>([\s\S]*?)<\/script>/;
const disposition = kind => ({side:'server',kind,regions:['late']});

export function projectPair(word, writerAddress) {
  let boundary, pending;
  let writable = true;
  const usedPayloads = new Set();
  const projected = [];
  for (const event of word) {
    if (event.side !== 'wire') {
      assert.ok(event.side !== 'server' || !['opening','content','handoff'].includes(event.kind),
        'Paired stream output must come from observed bytes');
      if (event.side === 'server') {
        if (event.kind === 'saved' || event.kind === 'end' || event.kind === 'failure') writable = false;
        if (event.kind === 'continue') writable = true;
      }
      projected.push(event);
      continue;
    }
    // Helper-only scripts produce no logical event for the TLA+ replay.
    assert.ok(writable,'Paired bytes outside the writable stream phase');
    let {bytes} = event;
    assert.ok(typeof bytes === 'string' && bytes.length,'Missing paired stream bytes');
    if (boundary === undefined) {
      const m = opening.exec(bytes);
      assert.ok(m,'Unrecognized paired opening');
      boundary = m[1];
      if (writerAddress !== undefined) {
        assert.equal(boundary,writerAddress.toString(16),'Paired boundary disagrees with the pinned writer');
      }
      projected.push(disposition('opening'));
      bytes = bytes.slice(m[0].length);
    }
    while (bytes) {
      const p = payload.exec(bytes);
      const m = p ?? script.exec(bytes);
      assert.ok(m,'Unrecognized output or incomplete paired stream chunk');
      if (p) {
        assert.ok(pending === undefined && !usedPayloads.has(p[1]),'Overwritten or repeated paired content address');
        pending = p[1];
        usedPayloads.add(pending);
      } else {
        for (const {address,content} of instructions(m[1],'paired-stop')) {
          assert.equal(address,boundary,'Instruction does not name the original paired boundary address');
          if (content !== undefined) {
            assert.equal(content,pending,'Publication has no matching preceding content');
            pending = undefined;
          } else assert.equal(pending,undefined,'Handoff interrupted paired content');
          projected.push(disposition(content === undefined ? 'handoff' : 'content'));
        }
      }
      bytes = bytes.slice(m[0].length);
    }
    assert.equal(pending,undefined,'Unfinished paired content');
  }
  return projected;
}
