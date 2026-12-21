const file = 'TransitionScheduleCheck.tla';
function mutate(name, property, find, replace) {
  return {file, name, property, find, replace};
}
export default [
  mutate('start with the gate already settled', 'PendingLinked', '/\\ ready = FALSE', '/\\ ready = TRUE'),
  mutate('finish with the stale primary value', 'PendingLinked', 'IF ready THEN 1 ELSE 0', '0'),
  mutate('remove the settlement input', 'PendingLinked', 'Settle == ~ready', 'Settle == FALSE'),
  mutate('suppress suspended previews', 'PendingLinked',
    '~passive /\\ phase', '~passive /\\ ready /\\ phase'),
  mutate('retry before passive service', 'PendingLinked', 'Render ==\n  /\\ ~passive', 'Render ==\n  /\\ TRUE'),
  mutate('drop preview passive work on settlement', 'PendingLinked',
    "ready' = TRUE /\\ UNCHANGED <<dirty, source, phase, frame, passive, last",
    "ready' = TRUE /\\ passive' = FALSE /\\ UNCHANGED <<dirty, source, phase, frame, last"),
  mutate('skip final passive work', 'PendingLinked', "passive' = TRUE", "passive' = ~ready"),
  mutate('hide the already visible primary in a suspended transition', 'PendingLinked',
    'ELSE IF wrapped THEN "content" ELSE "fallback"', 'ELSE "fallback"'),
  mutate('clear pending at the preview', 'PendingLinked', 'wrapped /\\ ~ready', 'FALSE'),
  mutate('classify a store notification as deferred', 'PendingLinked',
    'IF source = "transition" THEN', 'IF source # "urgent" THEN'),
  mutate('publish the first optimistic patch instead of the last', 'PatchOrder',
    'Patched == [title |-> "second"', 'Patched == [title |-> "first"'),
  mutate('drop a queued notification before scheduling', 'AfterSettlement',
    'phase\' = "scheduled"', 'phase\' = "lost"'),
  mutate('leave the retry disabled after settlement', 'AfterSettlement',
    'phase \\in {"scheduled", "retry"}', 'phase = "scheduled"'),
  mutate('omit fair passive servicing', 'AfterSettlement',
    'Schedule!FairDrain(vars, Notify, Render, Flush)', 'WF_vars(Notify) /\\ WF_vars(Render)'),
  mutate('omit fair microtask servicing', 'AfterSettlement',
    'Schedule!FairDrain(vars, Notify, Render, Flush)', 'WF_vars(Render) /\\ WF_vars(Flush)'),
];
