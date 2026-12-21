const bothBounds = (name, property, find, replace) => ['', '.alt'].map(suffix => ({
  name: name + (suffix ? ' at alternate bound' : ''),
  file: 'StrictModeReconcilerComposition.tla',
  config: 'StrictModeReconcilerComposition' + suffix + '.cfg',
  property, find, replace,
}));

export default [
  ...bothBounds('Strict Mode delays layout cleanup until passive cleanup', 'RefinesRenderCommitAndReconciler',
    String.raw`trace' = trace \o Cleanup(lList) /\ pc' = "replay-passive-clean"
          [] pc = "replay-passive-clean" ->
               /\ trace' = trace \o Cleanup(pList)`,
    String.raw`trace' = trace /\ pc' = "replay-passive-clean"
          [] pc = "replay-passive-clean" ->
               /\ trace' = trace \o Cleanup(lList) \o Cleanup(pList)`),
  ...bothBounds('Strict Mode moves passive setup into layout replay', 'RefinesRenderCommitAndReconciler',
    String.raw`trace' = trace \o lList /\ pc' = "replay-passive-setup"
          [] OTHER ->
               /\ trace' = trace \o pList`,
    String.raw`trace' = trace \o lList \o pList /\ pc' = "replay-passive-setup"
          [] OTHER ->
               /\ trace' = trace`),
  ...bothBounds('Strict Mode allows replay to paint in the same turn', 'DoubleRenderAndReplayAddNoPublication',
    'rv, requests, visible, attached, phase, callbacks, retired>>\n\nComplete ==',
    'requests, visible, attached, phase, callbacks, retired>>\n  /\\ (UNCHANGED rv \\/ (C!Paint /\\ RC!Paint))\n\nComplete =='),
  {
    name: 'Strict Mode skips the next root publication ID',
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: 'C!Begin([id |-> screen.id + 1', replace: 'C!Begin([id |-> screen.id + 2',
  },
  {
    name: 'Strict Mode omits joint paint while passive work is owed',
    file: 'StrictModeReconcilerComposition.tla', property: 'PublicationEnabled',
    find: 'StrictReplay \\/ Complete \\/ Paint',
    replace: 'StrictReplay \\/ Complete \\/ (window = "idle" /\\ Paint)',
  },
  {
    name: "Strict Mode permits reusing the previous event at completion",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "smObs' = SM!Event(dev, strict, op, val,\n                       LayoutList(op, prevVal, val, hasLayout),\n                       PassiveList(op, prevVal, val, hasPassive),\n                       trace, SM!NoWindow)",
    replace: "smObs' \\in {smObs, SM!Event(dev, strict, op, val,\n                       LayoutList(op, prevVal, val, hasLayout),\n                       PassiveList(op, prevVal, val, hasPassive),\n                       trace, SM!NoWindow)}",
  },
  {
    name: "Strict Mode completion never reports the new trace",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "smObs' = SM!Event(dev, strict, op, val,\n                       LayoutList(op, prevVal, val, hasLayout),\n                       PassiveList(op, prevVal, val, hasPassive),\n                       trace, SM!NoWindow)",
    replace: "smObs' = smObs",
  },
  {
    name: "Strict Mode records a different previous value",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "prevVal' = val\n  /\\ trace' = <<>>",
    replace: "prevVal' \\in {val, 9}\n  /\\ trace' = <<>>",
  },
  {
    name: "Strict Mode queues another context",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "RC!Request([context |-> nextVal",
    replace: "RC!Request([context |-> 9",
  },
  {
    name: "Strict Mode installs a ticket with another value",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "[op |-> op, val |-> val,\n                  mutClean",
    replace: "[op |-> op, val |-> 9,\n                  mutClean",
  },
  {
    name: "Strict Mode also allows abandonment after rendering",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "pc' = IF Validate THEN \"render-2\" ELSE \"begin-commit\"",
    replace: "pc' \\in {IF Validate THEN \"render-2\" ELSE \"begin-commit\", \"aborted\"}",
  },
  {
    name: "Strict Mode also exhausts the operation budget in one completion",
    file: 'StrictModeReconcilerComposition.tla', property: 'RefinesRenderCommitAndReconciler',
    find: "ops' = ops + 1\n",
    replace: "ops' \\in {ops + 1, MaxOps}\n",
  },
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
