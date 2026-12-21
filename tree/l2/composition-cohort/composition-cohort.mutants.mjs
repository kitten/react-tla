const change = (name, property, find, replace, alternate = false) => ({
  name, property, find, replace,
  file: 'CompositionCohort.tla',
  config: alternate ? 'CompositionCohort.alt.cfg' : 'CompositionCohort.cfg',
});

const staleView = "view' = IF Len(queue) = Urgent /\\ completed' = DOMAIN queue THEN view ELSE ViewFrame(kind, ready)";
const publication = `view' = ViewFrame(kind, ready)
        /\\ history' = Append(history, [work |-> slot, walk |-> recorded, kind |-> kind,
                  before |-> view, after |-> view'`;

export default [
  change('rewrite an earlier pending observation at publication', 'SealUsesReceivedReply',
    "history' = Append(history,", "history' = Append([i \\in DOMAIN history |-> " +
      "[history[i] EXCEPT !.before.pending = ~@]],", true),
  change('record a planned cohort view while leaving the old view installed', 'SealUsesReceivedReply',
    publication, publication.replace("view' = ViewFrame(kind, ready)", staleView)
      .replace("after |-> view'", "after |-> ViewFrame(kind, ready)")),
  change('use the smallest selected ID as the cohort result', 'SelectedViewAndOwner',
    'j <= i]', 'j >= i]', true),
  {
    name: "CompositionCohort delays live replies until mandatory",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "CurrentReply ==",
    replace: "CurrentReply ==\n  /\\ NeedsReply",
  },
  {
    name: "CompositionCohort forbids paint before passive work",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "\\/ R!Paint",
    replace: "\\/ (rootPhase = \"settled\" /\\ R!Paint)",
  },
  {
    name: "CompositionCohort holds stale replies until the live ticket is gone",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "StaleReply ==",
    replace: "StaleReply ==\n  /\\ slot = NoSlot",
  },
  {
    name: "CompositionCohort omits arrivals",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "Arrivals \\/ Host \\/ Replies",
    replace: "FALSE \\/ Host \\/ Replies",
  },
  {
    name: "CompositionCohort omits host",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "Arrivals \\/ Host \\/ Replies",
    replace: "Arrivals \\/ FALSE \\/ Replies",
  },
  {
    name: "CompositionCohort omits replies",
    file: "CompositionCohort.tla",
    property: "CompositionCohortEnabled",
    find: "Arrivals \\/ Host \\/ Replies",
    replace: "Arrivals \\/ Host \\/ FALSE",
  },
  change('truncate the first deferred cut before losing the ticket to sync', 'CaptureUsesSubmissionCut',
    'LET cut == Len(queue) + 1',
    'LET cut == IF arrival = "paused" /\\ UnsentUrgent /\\ root = "d1" THEN Len(queue) ELSE Len(queue) + 1', true),
  change('resume paused cohort despite urgent arrival', 'WorkClassAndPreemption',
    '~Preempt /\\ arrival = "sealed" /\\ P!Resume', 'P!Resume'),
  change('drop the second deferred class from the capture', 'WorkClassAndPreemption',
    'LanePolicy!Expand({root}, ClassesOf(live) \\cap Deferred)', '{root}', true),
  change('accept a stale reply by matching only cohort IDs', 'SelectedViewAndOwner',
    'packet.owner = slot.owner /\\ slot.seal = NoSeal', 'packet.ids = slot.ids /\\ slot.seal = NoSeal', true),
  change('replace content with fallback on blocked deferred work', 'SelectedViewAndOwner',
    'ELSE IF slot.root = Sync THEN "fallback" ELSE view.view', 'ELSE "fallback"'),
  change('keep the old live view on the last ready publication', 'SelectedViewAndOwner',
    "view' = ViewFrame(kind, ready)",
    staleView),
  change('seal an invented reply for a ticket that received none', 'SealUsesReceivedReply',
    'LET received == slot.reply', 'LET received == IF slot.reply = NoReply THEN ReplyFor(slot) ELSE slot.reply'),
  change('report submitted IDs as applied instead of the selected receipts', 'AppliedReceiptsAndResult',
    'R!Publication(RootFrame(acknowledged\'), <<>>)', 'R!Publication(RootFrame(DOMAIN queue), <<>>)'),
  change('show a queue receipt as a result without a sealed reply', 'AppliedReceiptsAndResult',
    'ELSE [view EXCEPT !.view = slot.seal.view, !.pending = kind = "transition"]',
    'ELSE [view EXCEPT !.view = slot.seal.view, !.value = ReplyFor(slot).payload, !.pending = kind = "transition"]'),
  change('finish the cohort on acknowledgement alone', 'MembershipAndFinish',
    'IF ready THEN completed \\cup slot.ids ELSE completed', 'completed \\cup slot.ids'),
  change('omit fairness for replies after the mount', 'Serviced',
    'WF_vars(Replies)', "WF_vars(Replies /\\ (slot.ids = {1} \\/ staleDelivered' # staleDelivered))"),
];
