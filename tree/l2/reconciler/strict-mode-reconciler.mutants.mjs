export default [
  ...['StartOp(nextOp, nextVal)', 'RenderCall1', 'RenderCall2', 'Complete', 'StrictReplay'].map(action => ({
    name: `StrictModeReconcilerComposition stalls ${action}`,
    file: 'StrictModeReconcilerComposition.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  {
    name: 'Strict Mode omits second development render body call',
    file: 'StrictModeReconcilerComposition.tla',
    find: 'pc\' = IF Validate THEN "render-2" ELSE "begin-commit"',
    replace: 'pc\' = "begin-commit"',
    property: 'StrictModeContractAgrees',
  },
  {
    name: 'Strict Mode drops passive cleanup from mount effect replay',
    file: 'StrictModeReconcilerComposition.tla',
    find: '/\\ trace\' = trace \\o Cleanup(pList) /\\ pc\' = "replay-layout-setup"',
    replace: '/\\ trace\' = trace /\\ pc\' = "replay-layout-setup"',
    property: 'StrictModeContractAgrees',
  },
  {
    name: 'Strict Mode replays effects on retained update in alternate profile',
    file: 'StrictModeReconcilerComposition.tla',
    config: 'StrictModeReconcilerComposition.alt.cfg',
    find: 'pc\' = IF Validate /\\ op = "mount" THEN "replay-layout-clean" ELSE "complete"',
    replace: 'pc\' = IF Validate /\\ op \\in {"mount", "update"} THEN "replay-layout-clean" ELSE "complete"',
    property: 'StrictModeContractAgrees',
  },
  {
    name: 'Strict Mode second render call bumps published screen id',
    file: 'StrictModeReconcilerComposition.tla',
    find: 'RenderCall2 ==\n  /\\ pc = "render-2"\n  /\\ trace\' = Append(trace, <<"render", val>>)\n  /\\ pc\' = "begin-commit"\n  /\\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs,\n                 rv, requests, visible, attached, phase, callbacks, retired>>',
    replace: 'RenderCall2 ==\n  /\\ pc = "render-2"\n  /\\ trace\' = Append(trace, <<"render", val>>)\n  /\\ pc\' = "begin-commit"\n  /\\ screen\' = [screen EXCEPT !.id = @ + 1]\n  /\\ UNCHANGED <<dev, strict, hasLayout, hasPassive, mounted, op, val, prevVal, ops, tokenGen, smObs,\n                 ticket, window, events, painted, requests, visible, attached, phase, callbacks, retired>>',
    property: 'DoubleRenderAndReplayAddNoPublication',
  },
  {
    name: 'Strict Mode paints during layout window violating RenderCommitContract',
    file: 'StrictModeReconcilerComposition.tla',
    find: '  /\\ C!Paint /\\ RC!Paint',
    replace: '  /\\ (IF window = "layout" THEN painted\' = screen.id /\\ UNCHANGED <<screen, ticket, window, events, requests, visible, attached, phase, callbacks, retired>> ELSE C!Paint /\\ RC!Paint)',
    property: 'RefinesRenderCommitAndReconciler',
  },
];
