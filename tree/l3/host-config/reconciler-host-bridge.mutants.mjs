export default [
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
