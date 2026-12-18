const module = 'CompositionRefLifetimes.tla';
const fault = (name, property, find, replace, options = {}) =>
  ({name, module, file: module, property, find, replace, ...options});

export default [
  fault('composition-activity-keeps-ref-on-hide', 'ActivityRef',
    "target' = B!SelectedHost(newHost, turn.show)", "target' = newHost"),
  fault('composition-ref-reuses-host-on-state-replacement', 'ChildHostBinding',
    'before # after \\/ replace', 'before = 0 \\/ replace'),
  fault('composition-ref-keeps-replacement-word-clear', 'ChildHostBinding',
    "target' = B!SelectedHost(newHost, turn.show)",
    "target' = IF name = \"replace\" THEN B!NoHost ELSE B!SelectedHost(newHost, turn.show)",
    {config: 'CompositionRefLifetimes.alt.cfg'}),
  fault('composition-ref-deletion-forgets-prior-list', 'HostNoticeEdge',
    'B!Notice(before, ds, next)',
    'B!Notice(IF next = <<>> THEN <<>> ELSE before, ds, next)'),
  fault('composition-activity-attaches-during-reveal-mutation', 'EffectsRefWindow',
    'IF currentInstance # B!NoHost /\\ target\' # target THEN L!Detach',
    'IF name = "activity" /\\ step > 0 /\\ ~shown /\\ turn.show THEN L!Attach(target\', "object")\n' +
      '           ELSE IF currentInstance # B!NoHost /\\ target\' # target THEN L!Detach'),
  fault('composition-layout-attaches-without-finishing', 'EffectsRefWindow',
    "window' = \"settled\"\n  /\\ UNCHANGED",
    "window' = (IF scenario = \"ordinary\" THEN \"await-layout\" ELSE \"settled\")\n  /\\ UNCHANGED"),
  fault('composition-ref-resets-reducer-on-host-replacement', 'ReducerRef',
    "cell' = NextCell(cell, owner, turn.actions)",
    "cell' = NextCell(IF turn.replace THEN EmptyCell ELSE cell, owner, turn.actions)",
    {config: 'CompositionRefLifetimes.alt.cfg'}),
  fault('composition-ref-captures-and-folds-stale-cell', 'ReducerCaptureEdge',
    "oldCell' = cell\n        /\\ cell' = NextCell(cell, owner, turn.actions)",
    "oldCell' = (IF turn.replace THEN [cell EXCEPT !.value = Initialize(1)] ELSE cell)\n" +
      "        /\\ cell' = NextCell(oldCell', owner, turn.actions)",
    {config: 'CompositionRefLifetimes.alt.cfg'}),
];
