const faults = [
  ['crossed reply', 'ReplyCorrelated'],
  ['duplicate effect', 'AuthorizedEffect'],
  ['forget reply', 'StableSettlement'],
  ['wrong result', 'CoherentResult'],
  ['unfair delivery', 'IssuedCallDelivered'],
].map(([fault, property]) => ({
  name: 'server-actions-' + fault.replaceAll(' ', '-'),
  file: 'FlightServerActions.tla',
  find: property === 'IssuedCallDelivered' ? 'Fault # "unfair delivery"' : 'Fault = "' + fault + '"',
  replace: property === 'IssuedCallDelivered' ? 'FALSE' : 'TRUE',
  property,
}));

export default [
  ...faults,
  {
    name: 'server-actions-batch-invocations', file: 'FlightServerActions.tla',
    find: 'Calls: ForgetReply(call)',
    replace: String.raw`Calls: ForgetReply(call)
  \/ /\ effects["a1"] = <<>> /\ effects["a2"] = <<>>
     /\ requests["a1"] # <<>> /\ requests["a2"] # <<>>
     /\ effects' = [effects EXCEPT !["a1"] = <<requests["a1"]>>, !["a2"] = <<requests["a2"]>>]
     /\ UNCHANGED <<requests, replies>>`,
    property: 'ReplyCorrelated',
  },
  ...[
    ['omit-a2', 'Calls == {"a1", "a2", "b1"}', 'Calls == {"a1", "b1"}', 'ReplyCorrelated'],
    ['overwrite-pending', 'requests[call] = <<>>\n  /\\ handler', 'effects[call] = <<>>\n  /\\ handler', 'ReplyCorrelated'],
    ['exclude-second-argument', 'arg \\in Arguments:', 'arg \\in {0}:'],
    ['let-b-flip', 'ELSE {"echo"}', 'ELSE Handlers'],
    ['stutter-invocation', "effects' = [effects EXCEPT ![call] = Append(@, requests[call])]", 'UNCHANGED effects'],
    ['stutter-delivery', "replies' = [replies EXCEPT ![call] = <<origin, Result(effect[1], arg)>>]", 'UNCHANGED replies'],
    ['skip-invocation', 'Calls: Invoke(call)', 'Calls: FALSE'],
    ['skip-delivery', 'Calls: Deliver(call, origin)', 'Calls: FALSE'],
    ['flip-echo', 'THEN arg ELSE 1 - arg', 'THEN 1 - arg ELSE arg', 'CoherentResult'],
  ].map(([name, find, replace, property = 'AuthorizedEffect']) => ({
    name: 'server-actions-' + name, file: 'FlightServerActions.tla', find, replace, property,
  })),
];
