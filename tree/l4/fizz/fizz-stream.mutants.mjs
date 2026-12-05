const model = (name, property, find, replace, target = {}) =>
  ({name, file:'FizzStreamContract.tla', property, find, replace, ...target});

export default [
  model('fizz-repeat-boundary-content', 'Addressed',
    'rs \\subseteq s.outstanding \\cap s.ready', 'rs \\subseteq s.regions \\cap s.ready',
    {config:'FizzStreamContract.alt.cfg'}),
  model('fizz-overwrite-opening', 'AppendOnly',
    '!.chunks = WithChunk(s,e),\n                             !.shown = @',
    '!.chunks = <<e>>,\n                             !.shown = @'),
  model('fizz-publish-before-available', 'AvailableContent',
    'rs \\subseteq s.outstanding \\cap s.ready', 'rs \\subseteq s.outstanding'),
  model('fizz-publish-opening-before-ready', 'ReadyOpening',
    's.openingReady /\\ ~s.stopped', '~s.stopped'),
  model('fizz-save-ready-but-unsent-content', 'SavedWork',
    ' /\\ rs \\cap s.ready = {}', ''),
  model('fizz-resume-forgets-open-boundaries', 'Continuation',
    '!.phase = "continuation", !.paused = FALSE',
    '!.phase = "continuation", !.paused = FALSE, !.outstanding = {}',
    {module:'FizzStreamCaller.tla'}),
  model('fizz-abort-abandons-already-published-content', 'AbortDisposition',
    '!.abandoned = s.regions \\ s.ready', '!.abandoned = s.regions'),
  model('fizz-close-with-unfinished-boundaries', 'Completion',
    ' /\\ s.outstanding = {} /\\ rs = {}', ' /\\ rs = {}'),
  model('fizz-import-enforces-explorer-budget', 'CallerProgress',
    'Offer(s,e,t) == Allows(s,e)', 'Offer(s,e,t) == actions < MaxActions /\\ Allows(s,e)',
    {module:'FizzStreamCaller.tla'}),
];
