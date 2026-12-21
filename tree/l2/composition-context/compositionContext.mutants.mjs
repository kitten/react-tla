const file = 'CompositionContext.tla';
const alternate = 'CompositionContext.alt.cfg';

const omit = (step, find, replace) => ({
  file, name: 'omit ' + step + ' from the context pilot', find, replace, property: 'ArmedCanPublish',
});

export default [
  {
    file, name: 'skip the initial memo body at the default token', property: 'SelectedMemoWork',
    find: 'LET rendered == screen.id = 0 \\/ HasSelectedWork',
    replace: 'LET rendered == HasSelectedWork',
  },
  {
    file, name: 'report selected replacement work at memo mount', property: 'SelectedMemoWork',
    find: "memoAttempt' = MemoObservation",
    replace: "memoAttempt' = [MemoObservation EXCEPT !.hasWork = IF screen.id = 0 THEN TRUE ELSE @]",
  },
  {
    file, name: 'erase the pilot bailout on every retained no-work update', property: 'SelectedMemoWork',
    find: 'LET rendered == screen.id = 0 \\/ HasSelectedWork',
    replace: 'LET rendered == TRUE',
  },
  {
    file, name: 'change the retained context dependency on abort', property: 'SelectedMemoWork',
    find: 'Other /\\ UNCHANGED <<rootFrame, memoValue, memoAttempt>>',
    replace: "Other /\\ memoValue' = (IF work # B!NoWork /\\ work' = B!NoWork THEN 99 ELSE memoValue) /\\ UNCHANGED <<rootFrame, memoAttempt>>",
  },
  ...['ArmContext'].map(action => ({
    name: `CompositionContext stalls ${action}`,
    file: 'CompositionContext.tla', property: 'ArmedCanPublish',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED pilotVars\nDisabled${action} ==`,
  })),
  omit('arm', 'ArmContext \\/ CommitContext', 'CommitContext'),
  omit('mutation', 'ArmContext \\/ CommitContext', 'ArmContext'),
  omit('layout', 'Abort \\/ Layout', 'Abort'),
  omit('the second provider', 'p \\in {1, 2}', 'p \\in {1}'),
  omit('deferred capture', 'l \\in {"sync", "deferred"} : Capture({l})', 'l \\in {"sync"} : Capture({l})'),
  {
    file, config: alternate, name: 'a late offer disarms the captured ticket', property: 'TicketPublication',
    find: ': Offer(p, v, l)',
    replace: ': (screen.id > 0 /\\ B!Offer(p, v) /\\ U!Dispatch(l)\n' +
      '       /\\ window\' = (IF window = "mutation" THEN "idle" ELSE window)\n' +
      '       /\\ UNCHANGED <<screen, ticket, events, painted, cv>>)',
  },
  {
    file, name: 'label both shadow readers as outer-owned', property: 'NearestProjection',
    find: 'owners |-> [slot \\in 1..4 |-> StackOwner(slot + 2)]',
    replace: 'owners |-> <<1, 1, 1, 1>>',
  },
  {
    file, name: 'skip a render ticket generation', property: 'TicketPublication',
    find: 'R!Begin([id |-> screen.id + 1,',
    replace: 'R!Begin([id |-> screen.id + 2,',
  },
  {
    file, config: alternate, name: 'strand an armed ticket after a late offer', property: 'ArmedCanPublish',
    find: '/\\ Publish\n  /\\ rootFrame',
    replace: '/\\ (work = B!NoWork \\/ Len(submitted) < work.cut)\n  /\\ Publish\n  /\\ rootFrame',
  },
  {
    file, name: 'acknowledge no root requests even when the spine value changes', property: 'RootProtocol',
    find: 'applied |-> RootReceipts(Selected)',
    replace: 'applied |-> {}',
  },
  {
    file, name: 'publish a coherent stale root context with old receipts', property: 'RootReads',
    find: 'rootFrame\' = RootSnapshot(Candidate)',
    replace: `rootFrame' = IF screen.id = 0 THEN RootSnapshot(Candidate)
                  ELSE [rootFrame EXCEPT !.id = Candidate.id]`,
  },
  {
    file, name: 'omit a root receipt when the context token is unchanged', property: 'RootReads',
    find: 'rootFrame\' = RootSnapshot(Candidate)',
    replace: `rootFrame' = [RootSnapshot(Candidate) EXCEPT
      !.applied = IF SelectedValues[SpineProvider] = rootFrame.context THEN rootFrame.applied ELSE @]`,
  },
  {
    file, name: 'bail out a retained reader with selected context work', property: 'SelectedMemoWork',
    find: 'LET rendered == screen.id = 0 \\/ HasSelectedWork',
    replace: 'LET rendered == screen.id = 0',
  },
  {
    file, config: alternate, name: 'classify any pending spine replacement as selected work', property: 'SelectedMemoWork',
    find: `/\\ \\E i \\in Selected \\ receipts : payloads[i].provider = SpineProvider
  /\\ SelectedValues[SpineProvider] # memoValue`,
    replace: `/\\ \\E i \\in DOMAIN submitted \\ receipts : payloads[i].provider = SpineProvider
  /\\ Admitted(DOMAIN submitted)[SpineProvider] # memoValue`,
  },
];
