const fault = (name, property, find, replace, config = 'CompositionReplay.cfg') => ({
  name, file: 'CompositionReplay.tla', config, property, find, replace,
});

export default [
  fault('replay-ref-stays-attached', 'RefReplay',
    '/\\ L!Detach', '/\\ UNCHANGED ref'),
  fault('replay-publishes-stale-pair', 'StrictRoot',
    '!.reads = Append(@, run.snapshot)', '!.reads = Append(@, 0)'),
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
