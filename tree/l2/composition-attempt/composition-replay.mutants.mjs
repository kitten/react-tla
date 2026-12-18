const fault = (name, property, find, replace, config = 'CompositionReplay.cfg') => ({
  name, file: 'CompositionReplay.tla', config, property, find, replace,
});

export default [
  fault('replay-ref-stays-attached', 'RefReplay',
    '/\\ L!Detach', '/\\ UNCHANGED ref'),
  fault('replay-publishes-stale-pair', 'StrictRoot',
    '!.reads = Append(@, run.snapshot)', '!.reads = Append(@, 0)'),
  fault('replay-omits-ordinary-layout-setup', 'OrdinaryCallbacks',
    'R!Layout(IF Mounting THEN <<LayoutEvent>> ELSE <<>>, Mounting)', 'R!Layout(<<>>, Mounting)'),
  fault('replay-inserts-ordinary-passive-cleanup', 'OrdinaryCallbacks',
    'R!Passive(<<PassiveEvent>>)',
    'R!Passive(<<[kind |-> "passive-clean", id |-> "subscription"], PassiveEvent>>)',
    'CompositionReplay.alt.cfg'),
  fault('replay-logs-effects-as-root-callbacks', 'ReplayFramesRoot',
    '/\\ UNCHANGED <<root, ref>>\n\nWrite ==',
    '/\\ callbacks\' = Append(callbacks, PassiveEvent)\n  /\\ UNCHANGED <<requests, visible, attached, phase, painted, retired, ref>>\n\nWrite =='),
  fault('replay-passive-reader-invents-refresh', 'StrictRoot',
    '!.queued = reader = "store" /\\ run.snapshot # visible.storeReads[1]',
    '!.queued = reader # "none" /\\ run.snapshot # visible.storeReads[1]', 'CompositionReplay.alt.cfg'),
  fault('replay-forgets-seen-service', 'SeenPublishes',
    '!.queued = reader = "store" /\\ run.snapshot # visible.storeReads[1]',
    '!.queued = FALSE', 'CompositionReplay.alt.cfg'),
];
