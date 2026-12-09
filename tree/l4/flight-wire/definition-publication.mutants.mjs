const file = 'FlightDefinitionPublication.tla';
const config = 'FlightDefinitionPublication.cfg';
const push = { file, config, property: 'PushOrder' };
const lookup = { file, config, property: 'InstallBeforeLookup' };
export default [
  // Server: the walk gets the reference but the pair is never queued.
  { ...push, name: 'definition-not-queued',
    find: "/\\ rq' = Append(rq, DefRow(next))", replace: "/\\ rq' = rq" },
  // Server: the counter does not advance, so a later ID repeats.
  { ...push, name: 'definition-id-reused',
    find: "/\\ next' = next + 1\n  /\\ UNCHANGED <<tasks, open, w,", replace: "/\\ next' = next\n  /\\ UNCHANGED <<tasks, open, w," },
  // Server: a flush hands the queued rows over out of push order.
  { ...push, name: 'definition-flush-reorders',
    find: "/\\ w' = w \\o SubSeq(rq, 1, n)", replace: "/\\ w' = w \\o SubSeq(rq, 2, n) \\o SubSeq(rq, 1, 1)" },
  // Client: rows complete out of word order.
  { ...lookup, name: 'definition-complete-any-row',
    find: '/\\ \\A q \\in 1 .. p - 1 : w[q].c\n', replace: '' },
  // Client: a model row is parsed before it completes.
  { ...lookup, name: 'definition-parse-incomplete',
    find: '/\\ w[p].c /\\ w[p].k = "model" /\\ w[p].id \\notin parsed', replace: '/\\ w[p].k = "model" /\\ w[p].id \\notin parsed' },
];
