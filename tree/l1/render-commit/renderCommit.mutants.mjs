const model = 'RenderCommit.tla';
const mutation = (name, property, find, replace, config) =>
  ({ name, property, find, replace, config, file: model });

export default [
  mutation('offer a partially walked tree', 'OfferIsComplete',
    '/\\ CanRender /\\ R!Complete\n  /\\ B!Offer(recorded\', proposal)',
    '/\\ CanRender /\\ R!Begin\n  /\\ B!Offer(attempt, proposal)'),
  { name: 'clear the claimed effects before mutation', property: 'ReadersOwnBatch', module: model,
    file: 'EffectListBoundary.tla', find: "active' = ready", replace: "active' = Empty" },
  mutation('skip settling empty effect lists', 'EffectsReady',
    'ELSE /\\ Close1 /\\ Close2 /\\ B!Release', 'ELSE /\\ UNCHANGED <<E1Vars, E2Vars>> /\\ B!Release',
    'RenderCommit.alt.cfg'),
  mutation('publish only a prefix of the claimed tree', 'AtomicAtPublication',
    "screen' = active\n  /\\ LET", "screen' = [active EXCEPT !.values = <<>>]\n  /\\ LET"),
  mutation('run layout setup parent first', 'EffectsOrdered',
    'FALSE, "layout-setup", FALSE)', 'FALSE, "layout-setup", TRUE)'),
  mutation('reuse live cleanup traversal for a deleted subtree', 'EffectsOrdered',
    "IF Present(1) THEN c \\o p ELSE p \\o c", "c \\o p"),
  mutation('permit paint between mutation and layout', 'EffectWindows',
    '/\\ cPhase = "idle" /\\ screen.id > painted', '/\\ cPhase # "before-mutation" /\\ screen.id > painted'),
  mutation('erase the public log while claiming the next commit', 'RefinesPublicCycle',
    "/\\ B!Claim\n  /\\ UNCHANGED <<RVars, E1Vars, E2Vars, proposal, screen, events, painted>>",
    "/\\ B!Claim /\\ events' = <<>>\n  /\\ UNCHANGED <<RVars, E1Vars, E2Vars, proposal, screen, painted>>"),
];
