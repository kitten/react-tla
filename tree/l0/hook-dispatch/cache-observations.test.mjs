import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {auditPublicBoundary, checkModule, stageProfile, withScratch} from '@0no-co/react-tla';
import {observeJson} from '../../../kit/host-replay.mjs';

test('cache caller declares separate input, comparison and fault premises', () => withScratch('cache-', dir => {
  const environment = new URL(import.meta.resolve('@0no-co/react-tla/environments/cache-observation.tla'));
  const caller = [stageProfile(dir, 'CacheCaller', String.raw`---- MODULE CacheCaller ----
EXTENDS Naturals, Sequences
C == INSTANCE CacheObservationEnvironment
VARIABLE work
Start == work = FALSE
Move == ~work /\ work' = TRUE
Committed == [deps |-> <<"a">>, memo |-> 1, callback |-> 2, cell |-> 3, current |-> "written"]
Attempt == [Committed EXCEPT !.deps = <<"b">>, !.memo = 4, !.callback = 5]
First == [Committed EXCEPT !.current = "empty"]
Retry == [First EXCEPT !.memo = 4, !.callback = 5, !.cell = 6]
Labels == {"a","b"}
Accept == [p \in Labels \X Labels |-> TRUE]
Seen == [calls |-> <<<<"a","b">>>>, caught |-> FALSE, rendered |-> work, observed |-> "a"]
Fault == [Seen EXCEPT !.caught = TRUE, !.rendered = FALSE, !.observed = "fallback"]
Matches ==
  /\ C!Reuse(Committed, Attempt, TRUE)
  /\ ~C!Reuse(Committed, [Attempt EXCEPT !.memo = 1], TRUE)
  /\ C!RefCell(Committed, Attempt, TRUE)
  /\ ~C!RefCell(Committed, Retry, TRUE)
  /\ C!Discard(First, Retry, <<Retry>>)
  /\ ~C!Discard(First, First, <<First>>)
  /\ C!Restore(Committed, Attempt, Committed, <<Committed>>)
  /\ ~C!Restore(Committed, Attempt, Attempt, <<Attempt>>)
  /\ C!Compare(Labels, Accept, "a", "b", FALSE, work, Seen)
  /\ ~C!Compare(Labels, Accept, "a", "b", TRUE, work, Seen)
  /\ C!ComparatorFault("a", "b", Fault)
  /\ ~C!ComparatorFault("a", "b", Seen)
====`, 'INIT Start\nNEXT Move\nINVARIANT Matches\nCHECK_DEADLOCK FALSE', {
    'CacheObservationEnvironment.tla': readFileSync(environment, 'utf8'),
  })];
  const declaredPremises = {
    cacheStableInputs: 'Fixed length token lists, fresh objects and one ref write before the update.',
    comparatorPureTotal: 'Each comparator is a Boolean table over every pair of prop tokens.',
    comparatorFault: 'Only the fault branch throws and the boundary publishes its fallback.',
  };
  const missing = auditPublicBoundary(caller).requiredPremises.map(row => row.id);
  expect(missing.sort()).toEqual(Object.keys(declaredPremises).sort());
  expect(auditPublicBoundary(caller, {declaredPremises}).requiredPremises).toEqual([]);
  const result = checkModule('CacheCaller.tla', 'CacheCaller.cfg', dir);
  expect(result.status, result.output).toBe(0);
}));

const script = fileURLToPath(new URL('cache-observations.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  for (const mode of ['development', 'production']) {
    test('cache observations ' + source + ' ' + mode, async () => {
      const rows = await observeJson(script, [source, mode], mode);
      expect(rows.updates).toHaveLength(16);
      expect(rows.discards).toHaveLength(3);
      expect(rows.restores).toHaveLength(4);
      expect(rows.comparisons).toHaveLength(256);
      expect(rows.faults).toHaveLength(4);
      const same = rows.updates.find(r => r.retained && r.before.deps[0] === 'NaN' && r.before.deps.length === 1);
      expect(same.after).toEqual(same.before);
      const [restore] = rows.restores;
      expect(restore.attempt.memo).not.toBe(restore.before.memo);
      expect(restore.publications).toEqual([restore.before]);
      const keep = rows.comparisons.find(r =>
        r.previous === 'left' && r.incoming === 'right' && r.table[1] && r.work && !r.refChanged);
      expect(keep.observation).toEqual({calls: [['left', 'right']], rendered: true, observed: 'left', caught: false});
      expect(rows.faults.every(r => r.observation.caught && r.observation.observed === 'fallback')).toBe(true);
    }, 30000);
  }
}
