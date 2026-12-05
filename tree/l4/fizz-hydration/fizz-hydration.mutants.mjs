const model = (name, property, find, replace, target = {}) =>
  ({name, file:'FizzHydrationContract.tla', property, find, replace, ...target});

export default [
  model('pairing-repeat-opening-on-receipt','ReceivedPrefix',
    '!.received = Append(@,chunk)', '!.received = Append(@,s.server.chunks[1])'),
  model('pairing-hydrate-waiting-fallback','Eligible',
    'kind = "begin" -> status \\in {"content","handoff"}', 'kind = "begin" -> TRUE',
    {config:'FizzHydrationContract.alt.cfg'}),
  model('pairing-reuse-mismatched-content','Origin',
    'status = "content" /\\ r \\notin s.different', 'status = "content"'),
  model('pairing-reuse-handed-off-fallback','Origin',
    'status = "content" /\\ r \\notin s.different', 'status = "handoff" \\/ (status = "content" /\\ r \\notin s.different)'),
  model('pairing-keep-stale-settled-view','Settled',
    'IF a.kind = "settle" THEN next.published ELSE @', '@'),
  model('pairing-deliver-to-unready-region','Interactive',
    '!.client = next,', '!.client = IF a.kind = "select" THEN [next EXCEPT !.delivered = Append(@,r)] ELSE next,'),
  model('pairing-charge-caller-receipt-budget','CallerProgress',
    '[] a = Consume ->', '[] a = Consume -> /\\ Len(s.received) < MaxChunks',
    {module:'FizzHydrationCaller.tla'}),
];
