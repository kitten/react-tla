const file = 'SuspenseTransitions.tla';
export default [
  ...['Start(kind, value, id, blockers)', 'Mount(id)', 'Preview(newBase)', 'Settle(token)'].map(action => ({
    name: `SuspenseTransitions stalls ${action}`,
    file: 'SuspenseTransitions.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  { file, name: 'admit primary with an unresolved blocker', property: 'SuspenseHandoff',
    find: '  /\\ Ready /\\ B!Consume', replace: '  /\\ work # "none" /\\ B!Consume' },
  { file, name: 'treat a retained transition as an urgent hide', property: 'ProtectRevealed',
    find: 'B!Protected(work, Visible) \\/ Visible.view = "fallback"',
    replace: 'Visible.view = "fallback"' },
  { file, name: 'clear transition pending in its urgent preview', property: 'TransitionHandoff',
    find: '          work \\in {"transition", "async", "optimistic"},',
    replace: '          FALSE,' },
  { file: 'SuspenseTransitionBoundary.tla', module: file, name: 'finish the second serial Action first',
    property: 'ActionOrder', config: 'SuspenseTransitions.alt.cfg',
    find: '  /\\ (token = "action-two" => "action-one" \\notin waiting)\n', replace: '' },
  { file, name: 'leak the admitted frame before mutation', property: 'Atomic',
    find: '  /\\ C!Begin([id |-> screen.id + 1, values |-> <<frame>>])',
    replace: `  /\\ window = "idle" /\\ window' = "mutation"
  /\\ ticket' = [id |-> screen.id + 1, values |-> <<frame>>]
  /\\ screen' = ticket' /\\ UNCHANGED <<events, painted>>` },
  { file, name: 'publish pending as true with the completed result', property: 'RefinesPublic',
    find: 'P!Frame("content", Identity, target, FALSE,',
    replace: 'P!Frame("content", Identity, target, TRUE,' },
];
