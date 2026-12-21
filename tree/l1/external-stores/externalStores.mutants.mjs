const file = 'ExternalStores.tla';
export default [
  ...['Write(value)', 'Dispatch(lane)', 'Read(value)', 'Start(lane)'].map(action => ({
    name: `ExternalStores stalls ${action}`,
    file: 'ExternalStores.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  { file: 'StoreWorkBoundary.tla', module: file, name: 'activate listeners before first publication',
    property: 'StoreHandoff', find: 'listening = FALSE', replace: 'listening = TRUE' },
  { file, name: 'drop the sync request from the subscription refresh', property: 'SyncHandoff',
    find: 'IF AnyRequest(version) THEN U!Dispatch(Sync) ELSE UNCHANGED UV',
    replace: 'UNCHANGED UV' },
  { file, name: 'omit first mount from consistency registration', property: 'UntrackedCovered',
    config: 'ExternalStores.alt.cfg', find: 'screen.id = 0 \\/ value # screen.values[Len(samples) + 1]',
    replace: 'IF screen.id = 0 THEN FALSE ELSE value # screen.values[Len(samples) + 1]' },
  { file, name: 'allow store writes after admission before publication', property: 'PublicationReady',
    find: '  /\\ window # "mutation"\n', replace: '' },
  { file, name: 'publish without reviewing registered snapshots', property: 'NoTear',
    find: 'S!Offer(S!Reviewing(B!ReviewSet, FALSE))', replace: 'UNCHANGED SV' },
  { file, name: 'skip a public commit identity during admission', property: 'RefinesPublic',
    find: 'id |-> screen.id + 1', replace: 'id |-> screen.id + 2' },
];
