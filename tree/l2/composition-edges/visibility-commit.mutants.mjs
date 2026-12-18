const fault = (name, property, find, replace, config = 'VisibilityCommit.cfg') => ({
  name, property, find, replace, config, file: 'VisibilityCommit.tla',
});

export default [
  fault('visibility-skip-reconnect', 'EffectSegments',
    'IF opens THEN E!Mount(<<0, 0>>) ELSE UNCHANGED ev', 'UNCHANGED ev'),
  fault('visibility-keep-hidden-ref', 'RefRetention',
    'F!Publish(Host(draft.show))', 'F!Publish(IF draft.before THEN "host" ELSE Host(draft.show))'),
  fault('visibility-drop-hide-debt', 'VisibilityDebt',
    'I!Begin(<<1>>, shown # now)', 'I!Begin(<<1>>, ~shown /\\ now)'),
  fault('visibility-drop-layout-log', 'OrdinaryCommit',
    'W!Layout(setup, HasPassive)', 'W!Layout(<<>>, HasPassive)'),
  fault('visibility-reset-hidden-value', 'OrdinaryCommit',
    "value' = draft.next", "value' = IF draft.before /\\ ~draft.show THEN 0 ELSE draft.next"),
  fault('visibility-count-replay-as-publication', 'ReplaySeparated',
    "trace \\o replayLog'", "trace \\o <<<<\"publish\", draft.next>>>> \\o replayLog'"),
  fault('visibility-skip-reveal-replay', 'ReplaySeparated',
    'IF NeedsReplay THEN "replay" ELSE "paint"',
    'IF NeedsReplay /\\ FirstVisible THEN "replay" ELSE "paint"',
    'VisibilityCommit.alt.cfg'),
  fault('visibility-ignore-inner-mode', 'VisibilityDebt',
    'now == \\A i \\in DOMAIN path : path[i] = "visible"', 'now == path[1] = "visible"',
    'VisibilityCommit.alt.cfg'),
  fault('visibility-block-reveal-layout', 'VisibilityTurnEnabled',
    '/\\ turn = "layout"\n  /\\ LET opens',
    '/\\ turn = "layout" /\\ (commits = 1 \\/ ~draft.show \\/ draft.before)\n  /\\ LET opens',
    'VisibilityCommit.alt.cfg'),
];
