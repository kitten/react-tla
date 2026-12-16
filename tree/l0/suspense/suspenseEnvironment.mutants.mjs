export default [
  {
    name: 'reveal bypasses ShowContent readiness and identity guard',
    file: '../../../public/environments/SuspenseEnvironment.tla',
    module: 'SuspenseEnvironmentCheck.tla',
    find: '  /\\ Boundary!ShowContent(screen, Boundary!Content(id), ready, id)\n',
    replace: '',
    property: 'RevealRequiresReadyAndStableIdentity',
  },
  {
    name: 'reveal allows switching mounted identity on wider Identities bound',
    file: '../../../public/environments/SuspenseEnvironment.tla',
    config: 'SuspenseEnvironmentCheck.alt.cfg',
    find: '  /\\ Boundary!ShowContent(screen, Boundary!Content(id), ready, id)',
    replace: '  /\\ ready',
    property: 'RevealRequiresReadyAndStableIdentity',
  },
  {
    name: 'fallback drops mounted primary identity to 0',
    file: '../../../public/environments/SuspenseEnvironment.tla',
    module: 'SuspenseEnvironmentCheck.tla',
    find: 'FallbackOf(before) == [view |-> "fallback", identity |-> before.identity]',
    replace: 'FallbackOf(before) == [view |-> "fallback", identity |-> 0]',
    property: 'FallbackRetainsMountedIdentity',
  },
];
