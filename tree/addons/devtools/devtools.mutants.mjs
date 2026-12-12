const file = 'DevToolsHook.tla';
export default [
  { name: 'devtools-clears-unsupported-on-attach', file, property: 'Registration',
    find: '@ \\/ ~e.flag', replace: '~e.flag' },
  { name: 'devtools-retains-unmounted-root', file, property: 'Membership',
    find: 'ELSE @ \\ {e.item}', replace: 'ELSE @' },
  { name: 'devtools-forwards-before-root-index-update', file, config: 'DevToolsHook.alt.cfg', property: 'Routing',
    find: "Forward(state', e)", replace: 'Forward(state, e)' },
  { name: 'devtools-caller-requires-budget', file: 'DevToolsHookCaller.tla', property: 'CallerAvailability',
    find: '/\\ UNCHANGED left', replace: '/\\ left > 0 /\\ UNCHANGED left' },
];
