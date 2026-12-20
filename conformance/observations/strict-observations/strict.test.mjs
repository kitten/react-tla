import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';
import { moduleIndex } from '../../../src/checker/specs.mjs';

const tree = fileURLToPath(new URL('../../../tree', import.meta.url));
const modules = moduleIndex(tree);
const capture = fileURLToPath(new URL('./capture.mjs', import.meta.url));

// @ref LLP 0467#b6
async function observe(mode, strict, rows) {
  return check({
    source: String.raw`---- MODULE StrictObservation ----
EXTENDS ReplayBatchComposition
VARIABLE observed
Start ==
  /\ Init /\ s.path = "dispatch" /\ s.source = 1
  /\ s.strict = ${tla(strict)} /\ s.dev = ${tla(mode === 'development')}
  /\ observed = <<>>
Advance ==
  /\ Next
  /\ LET callbacks == Tokens(SubSeq(s'.trace, Len(s.trace)+1, Len(s'.trace)))
         send == IF s.receipt = NoReceipt /\ s'.receipt # NoReceipt
                 THEN <<<<"dispatch", Head(s'.receipt.actions)>>>> ELSE <<>>
         ref == IF s.rawRef # s'.rawRef THEN <<<<"ref", s'.rawRef>>>> ELSE <<>>
         heldAtMutation == IF s.pc = "publish" THEN <<<<"held", s'.rawRef>>>> ELSE <<>>
         connect == s'.rawRef = "root"
     IN observed' = observed
          \o (IF connect THEN ref ELSE <<>>)
          \o callbacks \o send \o heldAtMutation
          \o (IF connect THEN <<>> ELSE ref)
Unmatched == s.pc # "done" \/ observed # ${tla(rows)}
====`,
    config: `INIT Start
NEXT Advance
CONSTANTS MaxSlots = 2 ChangeDeps = {TRUE}
INVARIANTS OrdinaryAndReplay RefBoundary CommitBoundary ReplayBatch RenderCommitBoundary EnabledTurn Unmatched
CHECK_DEADLOCK FALSE`,
    loadModule(name) {
      const paths = modules.get(name);
      if (!paths) return;
      expect(paths).toHaveLength(1);
      return readFileSync(join(tree, paths[0], name + '.tla'), 'utf8');
    },
  });
}

const builds = ['main', 'release'].flatMap(source =>
  ['development', 'production'].map(mode => ({ source, mode })));

test.each(builds)('$source $mode root replay on a retained host', async ({ source, mode }) => {
  const traces = JSON.parse(execFileSync(process.execPath, [capture, source], {
    env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8',
  }));
  for (const strict of [false, true]) {
    const rows = traces[Number(strict)];
    const validating = mode === 'development' && strict;
    expect(rows.filter(([key]) => key === 'publish')).toEqual(validating
      ? [['publish', 0], ['publish', 1]] : [['publish', 0]]);
    const accepted = await observe(mode, strict, rows);
    expect(accepted.status, accepted.failure?.message).toEqual('invariant-violation');
    expect(accepted.violation.name).toBe('Unmatched');
    const altered = validating ? [
      rows.filter(([key, value]) => !(key === 'ref' && value === 'clear')),
      rows.filter(([key]) => key !== 'dispatch'),
      rows.map(([key, value]) => key === 'held' && value === 'root' ? ['held', 'clear'] : [key, value]),
      rows.flatMap(row => row[0] === 'dispatch' ? [row, ['publish', 0]] : [row]),
      rows.slice(0, rows.findIndex(([key, value]) => key === 'render' && value === 1)),
    ] : [[rows[0], ...rows]];
    for (const wrong of altered) {
      expect(wrong).not.toEqual(rows);
      const rejected = await observe(mode, strict, wrong);
      expect(rejected.status, rejected.failure?.message).toBe('success');
      expect(rejected.distinctStates).toBe(accepted.distinctStates);
    }
  }
});
