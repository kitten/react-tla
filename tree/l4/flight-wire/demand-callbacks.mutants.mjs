export default [
  ['demand-callbacks-drop-app-fill', '', 'JointDelivery',
    'THEN A(i)!Fill',
    "THEN front' = front + 1 /\\ UNCHANGED <<phase, regs, waiting, calls, grants, native, jobEOF>>"],
  ['demand-callbacks-complete-calls-before-eof', '.alt', 'CaptureAndReads',
    'IF eof THEN TRUE ELSE rows = 2 /\\ issued < cut',
    'IF eof \\/ rows = D!Last THEN TRUE ELSE rows = 2 /\\ issued < cut'],
  ['demand-callbacks-rewrite-capture', '', 'StableCapture',
    'D!Commit /\\ UNCHANGED app',
    `reads # <<>> /\\ host = <<>> /\\ host' = D!View(reads)
    /\\ submission' = <<rows, eof, submission[3]>>
    /\\ UNCHANGED <<pair, slot, frame, rows, eof, issued, cells, reg, kind, grant,
                    job, reads, policy, reserved, app>>`],
  ['demand-callbacks-unserviced-native-reaction', '.alt', 'JointCompletion',
    ' /\\ WF_vars(Fixed(AppReaction))', ''],
  ...['', '.alt'].flatMap(variant =>
    [['zero', '0'], ['before-last', 'D!Want - 1'], ['all', 'D!Want']].map(([cut, value]) => [
      'demand-callbacks-witness-' + (variant ? 'zero-' : 'mixed-') + cut,
      variant, 'ExcludeJointCompletionWitness', 'WitnessCut == -1', 'WitnessCut == ' + value,
    ]),
  ),
].map(([name, variant, property, find, replace]) => ({
  name,
  file: 'FlightDemandCallbacks.tla',
  config: 'FlightDemandCallbacks' + variant + '.cfg',
  property,
  find,
  replace,
}));
