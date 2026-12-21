const file = 'DevToolsHook.tla';
export default [
  { name: 'devtools-omit-unsupported', file, property: 'Registration',
    find: 'flag \\in BOOLEAN}', replace: 'flag \\in {TRUE}}' },
  { name: 'devtools-omit-root-removal', file, property: 'Membership',
    find: 'mounted \\in BOOLEAN}', replace: 'mounted \\in {TRUE}}' },
  { name: 'devtools-omit-post', file, property: 'Routing', config: 'DevToolsHook.alt.cfg',
    find: 'kind \\in {"unmount", "post"}, id', replace: 'kind \\in {"unmount"}, id' },
  { name: 'devtools-driver-skips-unmount', file, property: 'Routing',
    find: 'Inputs(state): Receive(e)', replace: 'Inputs(state): e.kind # "unmount" /\\ Receive(e)' },
  { name: 'devtools-clears-unsupported-on-attach', file, property: 'Registration',
    find: '@ \\/ ~e.flag', replace: '~e.flag' },
  { name: 'devtools-retains-unmounted-root', file, property: 'Membership',
    find: 'ELSE @ \\ {e.item}', replace: 'ELSE @' },
  { name: 'devtools-forwards-before-root-index-update', file, config: 'DevToolsHook.alt.cfg', property: 'Routing',
    find: "Forward(state', e)", replace: 'Forward(state, e)' },
  { name: 'devtools-caller-requires-budget', file: 'DevToolsHookCaller.tla', property: 'CallerAvailability',
    find: '/\\ UNCHANGED left', replace: '/\\ left > 0 /\\ UNCHANGED left' },
];
