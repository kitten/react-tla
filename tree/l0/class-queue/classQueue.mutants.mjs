const file = 'ClassQueue.tla';
const caller = 'ClassQueueCaller.tla';
export default [
  {name: 'class-queue-loses-replay', file, property: 'CandidateMatches',
    find: 'IF kept = <<>> THEN kept ELSE Append(kept, [item EXCEPT !.replay = TRUE])',
    replace: 'kept'},
  {name: 'class-queue-drops-force', file, property: 'ForceMatches',
    find: 'force \\/ item.call.kind = "force"', replace: 'force'},
  {name: 'class-queue-repeats-callback', file, property: 'CallbackPlan',
    find: 'item.call.callback /\\ ~item.replay', replace: 'item.call.callback'},
  {name: 'class-queue-drops-committed-callback', file, property: 'CallbackDelivery',
    find: "layout' = candidate.result.callbacks", replace: "layout' = <<>>"},
  {name: 'class-queue-publishes-in-prepare', file, property: 'PublicationMatches',
    find: '/\\ UNCHANGED <<qvars, base, retained, drained, layout, delivered>>\n\nDiscard',
    replace: "/\\ value' = candidate'.result.state\n  /\\ UNCHANGED <<requests, acknowledged, calculations, base, retained, drained, layout, delivered>>\n\nDiscard"},
  {name: 'class-queue-alt-loses-replay', file, config: 'ClassQueue.alt.cfg', property: 'CandidateMatches',
    find: 'IF kept = <<>> THEN kept ELSE Append(kept, [item EXCEPT !.replay = TRUE])',
    replace: 'kept'},
  {name: 'class-queue-caller-needs-local-budget', file: caller, property: 'CallerProgress',
    find: '/\\ position < 10', replace: '/\\ position < 10 /\\ MaxCalls > 0'},
  {name: 'class-queue-caller-applies-deferred-early', file: caller, property: 'CallerObservesRebase',
    find: 'position = 4 -> Prepare({"sync"})', replace: 'position = 4 -> Prepare({"sync", "defer"})'},
];
