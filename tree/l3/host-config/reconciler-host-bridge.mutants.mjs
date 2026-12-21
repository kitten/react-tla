const stutter = (action, persistence = false) => ({
  name: 'host bridge stutters instead of ' + action + (persistence ? ' in persistence' : ' in mutation'),
  file: 'ReconcilerHostBridge.tla',
  ...(persistence && { config: 'ReconcilerHostBridge.alt.cfg' }),
  property: 'PublicationEnabled',
  find: '\n' + action + ' ==',
  replace: '\n' + action + ' == UNCHANGED vars\nDisabled' + action + ' ==',
});

export default [
  {
    name: 'bridge begins with an orphan Test node',
    file: 'ReconcilerHostBridge.tla',
    find: 'testHost = TH!Start\n',
    replace: 'testHost = TH!Result(TH!Start,TH!Create("orphan","element","box","value"))\n',
    property: 'WindowAligned',
  },
  {
    name: 'bridge omits the same-key replacement input',
    file: 'ReconcilerHostBridge.tla',
    find: '  [context |-> 3, children |-> <<<<"a", "alt">>>>],', replace: '',
    property: 'PublicationEnabled',
  },
  {
    name: 'bridge aliases empty and replacement contexts',
    file: 'ReconcilerHostBridge.tla', config: 'ReconcilerHostBridge.alt.cfg',
    find: 'context |-> 4,', replace: 'context |-> 3,',
    property: 'PublicationEnabled',
  },
  {
    name: 'bridge starts a request with its discard already spent',
    file: 'ReconcilerHostBridge.tla', config: 'ReconcilerHostBridge.alt.cfg',
    find: "discarded' = FALSE", replace: "discarded' = TRUE",
    property: 'PublicationEnabled',
  },
  {
    name: 'bridge aliases all later tokens to the third',
    file: 'ReconcilerHostBridge.tla',
    find: 'TLCValues!ToString(n)', replace: 'TLCValues!ToString(IF n > 3 THEN 3 ELSE n)',
    property: 'RetiredTokensAgree',
  },
  {
    name: 'bridge skips a fresh token between requests',
    file: 'ReconcilerHostBridge.tla',
    find: "nextGen' = rec.nextGen", replace: "nextGen' = rec.nextGen + 1",
    property: 'RetiredTokensAgree',
  },
  {
    name: 'bridge discards the rebuilt candidate again',
    file: 'ReconcilerHostBridge.tla', config: 'ReconcilerHostBridge.alt.cfg',
    find: '  /\\ ~discarded', replace: '  /\\ TRUE',
    property: 'PublicationEnabled',
  },
  {
    name: 'bridge charges two commits for the second publication',
    file: 'ReconcilerHostBridge.tla',
    find: "commits' = commits + 1",
    replace: "commits' = IF commits = 1 THEN 3 ELSE 1",
    property: 'WindowAligned',
  },
  ...[
    ['omit Fabric replacement', "/\\ FS!Replace(fabricRevs, TargetTokens, fabricRevs')", '/\\ UNCHANGED fabricRevs'],
    ['omit Fabric mount', "fabricMounted' = Append(fabricMounted, Len(fabricRevs))", 'UNCHANGED fabricMounted'],
    ['mount a future revision', 'Append(fabricMounted, Len(fabricRevs))', 'Append(fabricMounted, Len(fabricRevs) + 1)'],
  ].map(([name, find, replace]) => ({
    name, find, replace, file: 'ReconcilerHostBridge.tla', config: 'ReconcilerHostBridge.alt.cfg',
    property: 'PublishedTreeMatchesReconciler',
  })),
  ...[
    ['host', 'H!Call("create", tok, val, <<>>)'],
    ['noop', 'N!Call("create", tok, "", "", val, <<>>)'],
    ['test', 'TH!Create(tok, "element", "box", val)'],
    ['DOM', 'DH!Surface("finish", tok, "", val, "", FALSE)'],
  ].map(([host, find]) => ({
    name: 'bridge loses ' + host + ' value', file: 'ReconcilerHostBridge.tla',
    find, replace: find.replace('val', '""'), property: 'PublishedTreeMatchesReconciler',
  })),
  ...['Submit(req)', 'AllocateHost', 'Paint'].flatMap(action => [stutter(action), stutter(action, true)]),
  stutter('FinalizeDomHost'),
  ...['StartPersistenceSet', 'AppendPersistenceChild', 'SealPersistenceCandidate', 'DiscardPersistenceCandidate']
    .map(action => stutter(action, true)),
  {
    name: 'reconciler begins commit without opening host commit window',
    file: 'ReconcilerHostBridge.tla',
    find: '  /\\ H!Offer(Mode, host, H!Call("prepare", "", "", <<>>), host\')',
    replace: '  /\\ UNCHANGED host',
    property: 'WindowAligned',
  },
  {
    name: 'persistence publish forgets to replace host roots before reset',
    file: 'ReconcilerHostBridge.tla',
    config: 'ReconcilerHostBridge.alt.cfg',
    find: '  /\\ H!Offer("persistence", host, H!Call("replace", "", "", <<>>), host\')',
    replace: '  /\\ host\' = [host EXCEPT !.stage = "none", !.pending = <<>>]',
    property: 'PublishedTreeMatchesReconciler',
  },
  {
    name: 'mutation remove forgets to retire token on HostConfigContract',
    file: 'ReconcilerHostBridge.tla',
    find: '     IN /\\ H!Offer("mutation", host, H!Call("remove", tok, "", <<>>), host\')',
    replace: '     IN /\\ host\' = [host EXCEPT !.roots = H!Without(@, tok)]',
    property: 'RetiredTokensAgree',
  },
  {
    name: 'bridge paints during layout window violating RenderCommitContract',
    file: 'ReconcilerHostBridge.tla',
    find: '  /\\ C!Paint /\\ RC!Paint',
    replace: '  /\\ (IF window = "layout" THEN painted\' = screen.id /\\ UNCHANGED <<screen, ticket, window, events, requests, visible, attached, phase, callbacks, retired>> ELSE C!Paint /\\ RC!Paint)',
    property: 'RefinesReconcilerAndHostContracts',
  },
];
