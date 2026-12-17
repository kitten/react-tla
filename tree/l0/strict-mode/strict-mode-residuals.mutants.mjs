const file = 'StrictModeResiduals.tla';
export default [
  {name: 'replay-readers-skipped', file, property: 'TwoReaders',
    find: 'ReplayReaders == TRUE',
    replace: 'ReplayReaders == FALSE'},
  {name: 'held-copies-store', file, property: 'UpdateResubscribe',
    find: 'HeldMisses == TRUE',
    replace: 'HeldMisses == FALSE'},
  {name: 'render-double-collapsed', file, property: 'RenderInterleave',
    find: 'RenderDouble == TRUE',
    replace: 'RenderDouble == FALSE'},
  {name: 'layout-listeners-present', file, config: 'StrictModeResiduals.alt.cfg', property: 'LayoutInterleave',
    find: 'ListenersClear == TRUE',
    replace: 'ListenersClear == FALSE'},
];
