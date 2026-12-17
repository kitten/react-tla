export default [
  {
    name: 'fallback allows transition to hide already revealed content',
    file: '../../../public/environments/SuspenseTransitionsEnvironment.tla',
    module: 'SuspenseTransitionsEnvironmentCheck.tla',
    find: '     IN /\\ Frames!Allows(visible, next, workKind, FALSE)',
    replace: '     IN /\\ Frames!Allows(visible, next, "urgent", FALSE)',
    property: 'ProtectedTransitionKeepsRevealed',
  },
  {
    name: 'completed result leaves pending set on primary profile',
    file: '../../../public/environments/SuspenseTransitionsEnvironment.tla',
    module: 'SuspenseTransitionsEnvironmentCheck.tla',
    find: '  /\\ LET next == Frames!Frame("content", id, target, FALSE,\n                              target, visible.base, visible.optimistic, FALSE)\n     IN /\\ Frames!Allows(visible, next, workKind, TRUE)',
    replace: '  /\\ LET next == Frames!Frame("content", id, target, TRUE,\n                              target, visible.base, visible.optimistic, FALSE)\n     IN /\\ TRUE',
    property: 'CompleteClearsPendingAndKeepsIdentity',
  },
  {
    name: 'completed result switches identity on wider Identities bound',
    file: '../../../public/environments/SuspenseTransitionsEnvironment.tla',
    config: 'SuspenseTransitionsEnvironmentCheck.alt.cfg',
    find: '     IN /\\ Frames!Allows(visible, next, workKind, TRUE)',
    replace: '     IN /\\ TRUE',
    property: 'CompleteClearsPendingAndKeepsIdentity',
  },
  {
    name: 'fallback publishes the work kind and target instead of committed primary fields',
    file: '../../../public/environments/SuspenseTransitionsEnvironment.tla',
    module: 'SuspenseTransitionsEnvironmentCheck.tla',
    find: '                              visible.pending, visible.input,',
    replace: '                              workKind = "transition", target,',
    property: 'FallbackKeepsPrimaryFields',
  },
];
