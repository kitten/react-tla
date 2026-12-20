import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {modelTraceAccepted, tlaTraceValue as tla} from '../../../kit/host-replay.mjs';
import {check} from '../../../src/models/engine/model-check.mjs';

const modules = new Map();
for (const [directory, names] of [
  ['../../l1/concurrent-updates', ['QueueSearch', 'ConcurrentUpdatesContract', 'HookPendingBoundary', 'JointLanePolicy']],
  ['../../l1/lanes-scheduler-work-loop', ['StarvationContract']],
  ['../../l2/reconciler', ['RootWorkBoundary']],
  ['../../../public/environments', ['ActionQueueEnvironment', 'UpdateQueueClassSelection']],
  ['../../../public/contracts', ['TransitionsContract', 'UpdateQueueContract']],
]) {
  for (const name of names) modules.set(name, readFileSync(new URL(directory + '/' + name + '.tla', import.meta.url), 'utf8'));
}

// @ref LLP 0449#b3
async function accepted(row, linked) {
  const result = await check({
    source: String.raw`---- MODULE SearchTrace ----
EXTENDS QueueSearch
Observed == ${tla(row)}
BeginReplay == Init /\ ~form /\ arrival = Observed.arrival /\ early = Observed.early
                    /\ policy = Observed.policy
NeverAccepted == ~(Complete /\ app.frames = Observed.frames /\ app.events = Observed.events
                    /\ Observed.completions = Completions
                    /\ Observed.queue = <<<<>>>> \o Words /\ app.replyAt = Observed.replyAt)
====`,
    config: 'CONSTANT Linked = ' + tla(linked) + '\nINIT BeginReplay\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule: name => modules.get(name),
  });
  return modelTraceAccepted(result);
}
export async function checkQueueSearch(rows, linked) {
  assert.equal(rows.length, 24);
  assert.equal(new Set(rows.map(r => [r.arrival, r.policy, r.early].join('/'))).size, 24);
  for (const row of rows) {
    const label = [row.arrival, row.policy, row.early].join('/');
    assert.ok(await accepted(row, linked), '0449#b3 complete action or queue word differs for ' + label);
    const wrong = structuredClone(row);
    if (row.policy === 'failed') wrong.events.push({kind:'start', id: 9, previous:0});
    else if (row.policy === 'empty') wrong.frames.push(wrong.frames.at(-1));
    else if (row.policy === 'return') wrong.frames[1][1] = 1;
    else if (row.early) wrong.completions.at(-1)[1] = 1;
    else wrong.queue[1] = row.arrival === 'before' ? [1] : [linked ? 3 : 2];
    assert.ok(!await accepted(wrong, linked), '0449#b3 accepted altered ' + label);
  }
}
