const module = 'CompositionRefLifetimes.tla';
const fault = (name, property, find, replace, options = {}) =>
  ({name, module, file: module, property, find, replace, ...options});

export default [
  fault('composition-activity-keeps-ref-on-hide', 'ActivityRef',
    "target' = B!SelectedHost(newHost, turn.show)", "target' = newHost"),
  fault('composition-ref-reuses-host-on-state-replacement', 'ChildHostBinding',
    'before # after \\/ replace', 'before = 0 \\/ replace'),
  fault('composition-layout-attaches-without-finishing', 'EffectsRefWindow',
    "window' = \"settled\"\n  /\\ UNCHANGED",
    "window' = (IF scenario = \"ordinary\" THEN \"await-layout\" ELSE \"settled\")\n  /\\ UNCHANGED"),
  fault('composition-ref-resets-reducer-on-host-replacement', 'ReducerRef',
    "cell' = NextCell(cell, owner, turn.actions)",
    "cell' = NextCell(IF turn.replace THEN EmptyCell ELSE cell, owner, turn.actions)",
    {config: 'CompositionRefLifetimes.alt.cfg'}),
];
