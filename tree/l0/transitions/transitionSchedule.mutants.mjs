const file = 'TransitionScheduleCheck.tla';
function mutate(name, property, find, replace) {
  return {file, name, property, find, replace};
}
export default [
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
