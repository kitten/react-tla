const fault = (name, property, find, replace) => ({
  name,
  file: 'CompositionWork.tla',
  property,
  find,
  replace,
});

export default [
  fault('composition-stale-store-frame', 'ContextStoreFrame',
    "                /\\ visibleStore' = ticket.sample",
    "                /\\ visibleStore' = IF {\"context\", \"store\"} \\subseteq ticket.work\n" +
    "                                     THEN visibleStore ELSE ticket.sample"),
  fault('composition-publish-failed-review', 'ContextStoreFrame',
    'IF retry\n           THEN', 'IF FALSE\n           THEN'),
  fault('composition-extend-sealed-cut', 'ContextQueueFrame',
    'Q!Publish(ticket.classes, ticket.cut, <<>>)', 'Q!Publish(ticket.classes, used + 1, <<>>)'),
  {
    ...fault('composition-drop-linked-class', 'ContextQueueFrame',
      'selected == {root} \\cup links', 'selected == {root}'),
    config: 'CompositionWork.alt.cfg',
  },
  fault('composition-drop-store-memo-work', 'StoreMemoCut',
    '(work # {} => body)', '(work \\ {"store"} # {} => body)'),
  fault('composition-drop-queue-memo-work', 'QueueMemoCut',
    '(work # {} => body)', '(work \\ {"queue"} # {} => body)'),
  fault('composition-notify-foreign-owner', 'NoticeRouting',
    'IF to = "owner"', 'IF to \\in {"owner", "other listener"}'),
  fault('composition-submit-notice-as-hook-call', 'NoticeRouting',
    '  /\\ UNCHANGED <<live, cutState, queue, context>>',
    '  /\\ IF to = "owner" /\\ live # visibleStore\n' +
    '     THEN Q!Submit([id |-> used + 1], Sync, {})\n' +
    '     ELSE UNCHANGED queue\n' +
    '  /\\ UNCHANGED <<live, cutState, context>>'),
  fault('composition-acknowledge-late-notice', 'NoticeRouting',
    "                /\\ served' = ticket.served",
    "                /\\ served' = [ticket.served EXCEPT !.notice = offered.notice]"),
  fault('composition-block-second-publication', 'EnabledTurns',
    "  /\\ ticket' = Empty", "  /\\ commits = 0\n  /\\ ticket' = Empty"),
  fault('composition-omit-provider-root-demand', 'EnabledTurns',
    'IF offered.provider > served.provider THEN {ProviderClass} ELSE {}',
    '{}'),
  fault('composition-count-all-pending-as-memo-work', 'BailoutOffered',
    '(work # {} => body)', '(work # {} \\/ Waiting # {} => body)'),
];
