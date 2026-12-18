const fault = (name, property, find, replace) => ({
  name: 'hidden-view-' + name,
  file: 'HiddenView.tla',
  property,
  find,
  replace,
});

export default [
  fault('fallback-target-is-retained-primary', 'ViewAndOwner',
    'HostFrame(hosts.primary, fallback, fallback)',
    'HostFrame(hosts.primary, fallback, IF hosts.primary = Clear THEN fallback ELSE hosts.primary)'),
  fault('attach-replacement-during-mutation', 'RefHandoff',
    'THEN R!Detach', "THEN ref' = nextHosts.target"),
  fault('allow-protected-hide', 'PublicationHandoff',
    '  /\\ frame.view = "empty" \\/ work.kind = "urgent"',
    '  /\\ TRUE'),
  fault('reuse-fallback-host', 'PublicationHandoff',
    'LET fallback == Fallback(work.id)', 'LET fallback == Fallback(1)'),
  fault('seal-before-resource-delivery', 'PublicationHandoff',
    'window = "settled" /\\ work.status = "ready"',
    'window = "settled" /\\ work.status \\in {"ready", "blocked"}'),
  fault('forget-retired-primary', 'PublicationHandoff',
    "retired' = IF frame.identity = 0 THEN retired ELSE retired \\cup {frame.identity}",
    "retired' = retired"),
  fault('seal-stale-reducer-value', 'ReducerHandoff',
    '!.value = Calculate(frame.value, work.batch)',
    '!.value = frame.value'),
  {
    ...fault('deliver-retired-request-to-replacement', 'PublicationHandoff',
      'id = work.id', '(id = work.id \\/ (epoch = 2 /\\ id < work.id))'),
    config: 'HiddenView.alt.cfg',
  },
  {
    ...fault('reverse-two-action-batch', 'ReducerHandoff',
      'Reduce(Reduce(value, batch[1]), batch[2])',
      'Reduce(Reduce(value, batch[2]), batch[1])'),
    config: 'HiddenView.alt.cfg',
  },
  {
    ...fault('substitute-admitted-batch-at-delivery', 'ReducerHandoff',
      '!.status = "ready", !.delivery = id',
      '!.status = "ready", !.delivery = id, ' +
      '!.batch = IF frame.identity # 0 /\\ work.batch = <<"inc", "double">> ' +
      'THEN <<"double", "inc">> ELSE work.batch'),
    config: 'HiddenView.alt.cfg',
  },
];
