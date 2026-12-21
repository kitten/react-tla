const fault = (name, property, find, replace) => ({
  name,
  file: 'CompositionWork.tla',
  property,
  find,
  replace,
});

const lateProvider = (name, property) => fault(name, property,
  "  /\\ offered' = [offered EXCEPT !.provider = @ + 1, !.token = token]\n" +
  '  /\\ UNCHANGED <<live, cutState, queue, context, observation>>',
  "  /\\ offered' = [offered EXCEPT !.provider = @ + 1, !.token = token]\n" +
  "  /\\ ticket' = IF ticket.cut > 0 /\\ ~ticket.rendered\n" +
  '               THEN [ticket EXCEPT !.provider = token] ELSE ticket\n' +
  '  /\\ UNCHANGED <<live, served, visibleStore, commits, queue, context, observation>>');

export default [
  fault('composition-omit-queue-input', 'EnabledTurns',
    '\\/ \\E lane \\in Classes : Submit(lane)', '\\/ FALSE'),
  fault('composition-lose-provider-token', 'EnabledTurns',
    '!.provider = @ + 1, !.token = token', '!.provider = @ + 1, !.token = 0'),
  fault('composition-block-post-cut-parent', 'EnabledTurns',
    '\\/ OfferParent \\/ WriteStore', '\\/ (ticket.cut = 0 /\\ OfferParent) \\/ WriteStore'),
  fault('composition-omit-foreign-delivery', 'EnabledTurns',
    '\\/ \\E to \\in {"owner", "other listener"} : Deliver(to)', '\\/ Deliver("owner")'),
  fault('composition-write-during-sync', 'EnabledTurns',
    '  /\\ ticket.root # Sync\n  /\\ live', '  /\\ TRUE\n  /\\ live'),
  fault('composition-serve-parent-beyond-cut', 'ContextQueueFrame',
    "                /\\ served' = ticket.served",
    "                /\\ served' = [ticket.served EXCEPT !.parent = offered.parent]"),
  fault('composition-drop-selected-parent', 'ContextQueueFrame',
    'parent |-> IF takeParent THEN offered.parent ELSE served.parent',
    'parent |-> served.parent'),
  fault('composition-stale-store-frame', 'ContextStoreFrame',
    "                /\\ visibleStore' = ticket.sample",
    "                /\\ visibleStore' = IF {\"context\", \"store\"} \\subseteq ticket.work\n" +
    "                                     THEN visibleStore ELSE ticket.sample"),
  fault('composition-publish-failed-review', 'ContextStoreFrame',
    'IF retry\n           THEN', 'IF FALSE\n           THEN'),
  fault('composition-drop-successful-review', 'ContextStoreFrame',
    'IF yieldingRead\n           THEN', 'IF retry\n           THEN'),
  lateProvider('composition-reticket-late-provider-store', 'ContextStoreFrame'),
  lateProvider('composition-reticket-late-provider-queue', 'ContextQueueFrame'),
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
  fault('composition-remove-resolve-route', 'EnabledTurns',
    '\\/ ChooseCut \\/ Resolve', '\\/ ChooseCut'),
  fault('composition-remove-reserve-route', 'EnabledTurns',
    '\\/ ChooseCut \\/ Resolve', '\\/ Resolve'),
  fault('composition-omit-provider-root-demand', 'EnabledTurns',
    'IF offered.provider > served.provider THEN {ProviderClass} ELSE {}',
    '{}'),
  fault('composition-count-all-pending-as-memo-work', 'BailoutOffered',
    '(work # {} => body)', '(work # {} \\/ Waiting # {} => body)'),
  fault('composition-remove-bailout-route', 'BailoutOffered',
    '\\/ ChooseCut \\/ Resolve', "\\/ (ChooseCut /\\ ticket'.rendered) \\/ Resolve"),
];
