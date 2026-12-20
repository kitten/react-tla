import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { modelTraceAccepted, tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';

function loadModule(name) {
  const prefix = {
    InterruptSelection: '../update-queue/',
    TransitionScheduleCheck: './',
    TransitionSchedule: '../../../public/environments/',
    UpdateQueueClassSelection: '../../../public/environments/',
    UpdateQueueContract: '../../../public/contracts/',
    SuspenseTransitionsContract: '../../../public/contracts/',
    TransitionsContract: '../../../public/contracts/',
  }[name];
  if (prefix) return readFileSync(new URL(prefix + name + '.tla', import.meta.url), 'utf8');
}

async function accepts(moduleText) {
  return modelTraceAccepted(await check({
    source: moduleText,
    loadModule,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
  }));
}

function interruptTrace(frames) {
  const digits = frames.map(s => [...s].map(Number));
  return `---- MODULE InterruptTrace ----
EXTENDS InterruptSelection
NeverAccepted == ~(phase = "service" /\\ S!Quiescent /\\ frames = ${tla(digits)})
====`;
}

// Project the mask at dispatch, before either root flush. Unknown work
// would make this single-request schedule inapplicable.
function project(mask) {
  const sync = 2;
  const transitions = 0b0000000001111111111111100000000;
  assert.equal(mask & ~(sync | transitions), 0);
  return [mask & sync && 'sync', mask & transitions && 'transition'].filter(Boolean);
}

function trace(groups, patches) {
  const word = groups.map(({scheduled, ...group}) => ({...group, classes: project(scheduled)}));
  return String.raw`---- MODULE ScheduleTrace ----
EXTENDS TransitionScheduleCheck
Groups == ${tla(word)}
Rows == ${tla(patches)}
FrameOf(f) == S!Frame(f.view, f.identity, f.value, f.pending, 0, 10, 10, FALSE)
CheckGroup(g) ==
  LET first == g.frames[1]
      middle == g.frames[2]
      final == g.frames[3]
      work == {g.classes[i] : i \in DOMAIN g.classes}
  IN /\ first = [view |-> "content", pending |-> FALSE, identity |-> 1, value |-> 0]
     /\ Schedule!PendingFrame(FrameOf(first), FrameOf(middle), g.kind, work, FALSE)
     /\ Schedule!PendingFrame(FrameOf(first), FrameOf(final), g.kind, work, TRUE)
     /\ final.value = 1
     /\ g.passive = <<0, 1>>
Patches ==
  LET base == [title |-> "new", tag |-> 2]
      ops == <<"first", "second">>
  IN /\ T!Optimistic(ApplyChanges, PatchBase, <<>>, Rows[1])
     /\ T!Optimistic(ApplyChanges, PatchBase, ops, Rows[2])
     /\ T!Optimistic(ApplyChanges, base, ops, Rows[3])
     /\ T!Optimistic(ApplyChanges, base, <<>>, Rows[4])
NeverAccepted == ~(Init /\ Patches /\ \A i \in DOMAIN Groups : CheckGroup(Groups[i]))
====`;
}

export async function checkSchedule({ groups, optimistic, interrupt }) {
  assert.deepEqual(groups.map(group => group.kind), ['urgent', 'transition', 'store']);
  assert.deepEqual(groups.map(group => group.frames.length), [3, 3, 3]);
  assert.equal(optimistic.length, 4);
  assert.ok(await accepts(trace(groups, optimistic)), '0445#b1 pending, class or optimistic frame mismatch');
  assert.ok(await accepts(interruptTrace(interrupt)), '0445#b2 interrupt publication mismatch');
  assert.ok(!await accepts(interruptTrace(['', '1', '12'])));
  const wrong = optimistic.with(2, { ...optimistic[2], tag: 1 });
  assert.ok(!await accepts(trace(groups, wrong)));
  for (const edit of [
    copy => { copy[1].frames[1].pending = false; },
    copy => { copy[1].frames[1].view = 'fallback'; },
    copy => { copy[2].scheduled = copy[1].scheduled; },
    copy => { copy[2].passive.pop(); },
  ]) {
    const copy = structuredClone(groups);
    edit(copy);
    assert.ok(!await accepts(trace(copy, optimistic)));
  }
}
