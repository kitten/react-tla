export default [
  ...['Submit(nextModes, delta)'].map(action => ({
    name: `ActivityReconcilerComposition stalls ${action}`,
    file: 'ActivityReconcilerComposition.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  {
    name: 'reveal exposes outer Activity without checking nested hidden child',
    file: 'ActivityReconcilerComposition.tla',
    find: 'ComputeShown(m) == A!Visible(m)',
    replace: 'ComputeShown(m) == m[1] = "visible"',
    property: 'ActivityContractAgrees',
  },
  {
    name: 'reveal ignores third nested Activity boundary at depth 3',
    file: 'ActivityReconcilerComposition.tla',
    config: 'ActivityReconcilerComposition.alt.cfg',
    find: 'ComputeShown(m) == A!Visible(m)',
    replace: 'ComputeShown(m) == m[1] = "visible" /\\ (Len(m) < 2 \\/ m[2] = "visible")',
    property: 'ActivityContractAgrees',
  },
  {
    name: 'hiding resets retained child value to zero',
    file: 'ActivityReconcilerComposition.tla',
    find: 'ComputeValue(val, ch, isShown) == A!Apply(val, ch)',
    replace: 'ComputeValue(val, ch, isShown) == IF isShown THEN A!Apply(val, ch) ELSE 0',
    property: 'ActivityContractAgrees',
  },
  {
    name: 'hiding retires the Activity child lifetime token',
    file: 'ActivityReconcilerComposition.tla',
    find: 'KeepChild(isShown) == TRUE',
    replace: 'KeepChild(isShown) == isShown',
    property: 'IdentityRetainedAcrossVisibility',
  },
  {
    name: 'Activity paints during layout window violating RenderCommitContract',
    file: 'ActivityReconcilerComposition.tla',
    find: '  /\\ C!Paint /\\ RC!Paint',
    replace: '  /\\ (IF window = "layout" THEN painted\' = screen.id /\\ UNCHANGED <<screen, ticket, window, events, requests, visible, attached, phase, callbacks, retired>> ELSE C!Paint /\\ RC!Paint)',
    property: 'RefinesRenderCommitAndReconciler',
  },
];
