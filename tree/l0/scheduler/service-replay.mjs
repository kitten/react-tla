import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelTraceAccepted, tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';

const environment = readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/environments/scheduler.tla')), 'utf8');

// @ref LLP 0456#b2
export function serviceTrace(report) {
  return String.raw`---- MODULE ServiceTrace ----
EXTENDS Naturals, Sequences
E == INSTANCE SchedulerEnvironment
VARIABLE done
Init == done = FALSE
Next == done' = TRUE
Rows == ${tla(report.queues)}
Words == ${tla(report.schedules)}
Roots == ${tla(report.roots)}
Queue(row) ==
  LET n == Len(row.submitted)
      batch == SubSeq(row.submitted, 1, n-1)
      staged == [durable |-> <<>>, shared |-> <<>>, staged |-> batch]
      shared == [durable |-> <<>>, shared |-> batch, staged |-> <<>>]
      observed == [durable |-> row.read, shared |-> <<>>, staged |-> <<>>]
      canceled == IF row.stage = "paused" THEN {1} ELSE {}
      root == IF row.commits[1].ids = <<n>> THEN "sync" ELSE "d"
      live == IF row.stage = "paused" THEN {"sync", "d"} ELSE {"d"}
  IN /\ E!RootChoice(live, root, {}, {root})
     /\ E!Transfer(batch, staged, shared, "transfer")
     /\ E!Transfer(batch, shared, observed, "read")
     /\ E!Preemption(row.stage, batch, row.submitted[n], canceled, row.commits)

Callback(i, root) == [id |-> i, order |-> i, root |-> root, start |-> 0, expiration |-> 2]
RootOrder(row) ==
  LET order == <<2,1>>
      a == Callback(1,2)
      b == Callback(2,1)
      c == Callback(3,2)
      turn(i, sync, tasks, canceled) ==
        E!RootTurn(order, sync, tasks, canceled, 0, FALSE, row.turns[i])
  IN /\ Len(row.turns) = (IF row.kind = "replace" THEN 3 ELSE 2)
     /\ CASE row.kind = "sync" ->
               row.boundary = 2 /\ turn(1,{1,2},{},{}) /\ turn(2,{1},{},{})
          [] row.kind = "mixed" ->
               row.boundary = 1 /\ turn(1,{1},{a},{}) /\ turn(2,{},{a},{})
          [] row.kind = "tied" ->
               row.boundary = 0 /\ turn(1,{},{a,b},{}) /\ turn(2,{},{b},{})
          [] row.kind = "replace" ->
               /\ row.boundary = 1 /\ turn(1,{2},{a,b},{1})
               /\ turn(2,{},{a,b,c},{1}) /\ turn(3,{},{a,c},{1})

Schedule(word) ==
  LET starts == word.starts
      tasks == word.tasks
      canceled == {tasks[1].id}
      initial == IF word.delayed THEN 1 ELSE 2
      queue(i) == {tasks[j] : j \in
        IF i = 1 \/ (i = 2 /\ word.delayed) THEN 1..4
        ELSE IF i <= 3 THEN 1..3 ELSE {1,3}}
  IN /\ Len(starts) = 4
     /\ E!Continuation(starts[initial].task, starts[3].task, canceled)
     /\ \A i \in DOMAIN starts :
          LET event == starts[i]
          IN /\ event.task \in queue(i)
             /\ event.expired = (event.task.expiration <= event.now)
             /\ event.now = (IF i = 1 THEN 10 ELSE 5010)
             /\ E!TaskStart(queue(i), event.now, FALSE, i > 1, canceled, event.task.id)
NeverAccepted == ~(done /\ (\A i \in DOMAIN Rows : Queue(Rows[i]))
                        /\ (\A i \in DOMAIN Roots : RootOrder(Roots[i]))
                        /\ (\A i \in DOMAIN Words : Schedule(Words[i])))
====`;
}

async function accepted(report) {
  return modelTraceAccepted(await check({
    source: serviceTrace(report),
    loadModule: name => name === 'SchedulerEnvironment' ? environment : undefined,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
  }));
}

export async function checkService(report) {
  assert.deepEqual(report.queues.map(row => [row.stage, row.submitted]), [1, 2].flatMap(n =>
    ['paused', 'sealed', 'commit'].map(stage => [stage, n === 1 ? [1, 2] : [1, 2, 3]])));
  assert.deepEqual(report.schedules.map(word => word.delayed), [false, true]);
  assert.deepEqual(report.roots.map(row => row.kind), ['sync', 'mixed', 'tied', 'replace']);
  assert.ok(await accepted(report), '0456 service replay differs');
  for (const corrupt of [
    copy => { copy.queues[0].commits[0].ids = [1]; },
    copy => { copy.queues[1].commits[0].cut++; },
    copy => { copy.queues[2].commits[0].owner++; },
    copy => { copy.queues[3].read.reverse(); },
    copy => { copy.queues[4].commits[1].ids.pop(); },
    copy => { copy.roots[0].turns.reverse(); },
    copy => { copy.roots[1].boundary = 0; },
    copy => { copy.roots[2].turns.reverse(); },
    copy => { copy.roots[3].turns.splice(1, 2, 2, 1); },
    copy => { copy.schedules[0].starts[0].task = copy.schedules[0].tasks[0]; },
    copy => { copy.schedules[0].starts[1].task = copy.schedules[0].tasks[2]; },
    copy => { copy.schedules[1].starts[2].task.expiration++; },
    copy => { copy.schedules[1].starts[0].task = copy.schedules[1].tasks[3]; },
  ]) {
    const copy = structuredClone(report);
    corrupt(copy);
    assert.ok(!await accepted(copy), '0456 accepted altered word ' + corrupt);
  }
}
