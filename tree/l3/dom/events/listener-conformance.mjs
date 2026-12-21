import { checkTraceCursor } from '../../../../kit/replay-validation.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {check} from '../../../../src/models/engine/model-check.mjs';
import { modelTraceAccepted, observeTextSync, tlaHostValue as tla } from '../../../../kit/host-replay.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const config = read('DOMListeners.cfg').replace('SPECIFICATION Spec', 'SPECIFICATION TraceSpec')
  .replace(/^INVARIANTS .*$/m, 'INVARIANT NeverAccepted');

async function accepts(calls) {
  const source = `---- MODULE DOMListenerReplay ----
EXTENDS DOMListeners, FiniteSets
VARIABLE cursor
TraceInit == Init /\\ cursor = 0
TraceNext ==
  /\\ CASE cursor = 0 -> Mount("root", "doc")
       [] cursor = 1 -> Attach("child", "scroll")
       [] cursor = 2 -> Mount("portal", "doc")
       [] cursor = 3 -> Mount("other", "other-doc")
       [] OTHER -> FALSE
  /\\ cursor' = cursor + 1
  /\\ UNCHANGED remaining
  /\\ (cursor' = 4 => /\\ attached' = {${calls.map(tla).join(', ')}}
                     /\\ Cardinality(attached') = ${calls.length}
                     /\\ repeated' = {})
TraceSpec == TraceInit /\\ [][TraceNext]_<<vars,cursor>>
NeverAccepted == cursor < 4
====
`;
  const result = await check({source, config, loadModule: name =>
    ['DOMListeners', 'DOMListenerContract'].includes(name) ? read(name + '.tla') : undefined});
  if (!modelTraceAccepted(result)) return false;
  checkTraceCursor(result, {rows: 4, start: 0});
  return true;
}

const [build, variant] = process.argv.slice(2);
for (const source of build ? [build] : ['main', 'release']) {
  for (const mode of variant ? [variant] : ['development', 'production']) {
    const observed = JSON.parse(observeTextSync(
      fileURLToPath(new URL('observe-listeners.mjs', import.meta.url)), [source, mode], mode, 15000));
    assert.ok(await accepts(observed), `${source}/${mode} listener trace rejected`);
    assert.equal(await accepts(observed.concat(observed.find(call => call.kind === 'selectionchange'))), false);
    console.log(`PASS ${source}/${mode}: ${observed.length} registrations and duplicate control`);
  }
}
