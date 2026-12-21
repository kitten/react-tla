const fault = (name, property, find, replace, config = 'CompositionReplay.cfg') => ({
  name, file: 'CompositionReplay.tla', config, property, find, replace,
});

export default [
  fault('replay-misses-initial-subscription', 'ReplayFramesRoot',
    'PassiveEvent.id>>), !.watching = TRUE]', 'PassiveEvent.id>>), !.watching = FALSE]'),
  fault('replay-copies-a-single-sample', 'ReplayFramesRoot',
    '!.reads = Append(@, run.snapshot),\n             !.stage = IF Len(run.reads) = 0 THEN "sample" ELSE "publish"',
    '!.reads = <<run.snapshot, run.snapshot>>, !.stage = "publish"'),
  fault('replay-replaces-a-recorded-slot', 'ReplayFramesRoot',
    'storeReads |-> run.reads', 'storeReads |-> <<0, 0>>'),
  fault('replay-queues-during-reconnect', 'ReplayFramesRoot',
    '!.stage = "recheck", !.watching = TRUE',
    '!.stage = "offer", !.queued = reader = "store", !.watching = TRUE'),
  fault('replay-misses-passive-reader-paint', 'ReplayFramesRoot',
    '/\\ R!Paint', '/\\ IF reader = "effect" THEN UNCHANGED root ELSE R!Paint', 'CompositionReplay.alt.cfg'),
  fault('replay-ref-stays-attached', 'RefReplay',
    '/\\ L!Detach', '/\\ UNCHANGED ref'),
  fault('replay-layout-cleanup-follows-ref-cleanup', 'RefEffectOrder',
    '!.stage = "detach", !.trace = Append(@, <<"cleanup", LayoutEvent.id>>)]\n' +
      '       [] run.stage = "replay-passive-clean" ->\n' +
      '             run\' = [run EXCEPT !.stage = "write", !.watching = FALSE,\n' +
      '                     !.trace = Append(@, <<"cleanup", PassiveEvent.id>>)]',
    '!.stage = "detach"]\n' +
      '       [] run.stage = "replay-passive-clean" ->\n' +
      '             run\' = [run EXCEPT !.stage = "write", !.watching = FALSE,\n' +
      '                     !.trace = @ \\o <<<<"cleanup", LayoutEvent.id>>, <<"cleanup", PassiveEvent.id>>>>]'),
  fault('replay-incoherent-mount-stalls-publication', 'DriverCanAdvance',
    '!.reads = Append(@, run.snapshot)',
    '!.reads = Append(@, IF Mounting /\\ Len(run.reads) = 1 THEN Written ELSE run.snapshot)'),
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
  fault('replay-drops-gap-write', 'MountWindow',
    '!.snapshot = IF reader = "none" THEN @ ELSE Written', '!.snapshot = @'),
  fault('replay-hides-passive-window', 'MountWindow',
    'IF ~Mounting \\/ run.snapshot = value THEN K!NoWindow',
    'IF ~Mounting \\/ run.snapshot = value \\/ reader = "effect" THEN K!NoWindow',
    'CompositionReplay.alt.cfg'),
  fault('replay-forgets-seen-service', 'SeenPublishes',
    '!.queued = reader = "store" /\\ run.snapshot # visible.storeReads[1]',
    '!.queued = FALSE', 'CompositionReplay.alt.cfg'),
];
