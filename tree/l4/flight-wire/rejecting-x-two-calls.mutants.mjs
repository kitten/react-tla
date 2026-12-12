const file = 'FlightRejectingXTwoCalls.tla';

export default [
  ['unpublished-offer', 'stop <= published', 'stop <= Total', 'Framing'],
  ['premature-dispatch', "row' = CompleteRows(stop)",
    "row' = CompleteRows(stop) + (IF stop \\in Limits THEN 0 ELSE 1)", 'Framing'],
  ['skip-boundary-dispatch', "row' = CompleteRows(stop)", "row' = CompleteRows(stop - 1)", 'Framing'],
  ['premature-grant', 'row >= 2 /\\ root', 'row >= 1 /\\ root', 'Retained'],
  ['lose-item-on-error', '<<storage[1], "reason">>', '<<"reason", "reason">>', 'Retained'],
  ['collapse-reason-binding', '![site] = key', '![site] = IF key = 2 THEN 1 ELSE key', 'Retained'],
  ['notify-absent-handler', 'ELSE IF Matches(i, value)', 'ELSE IF TRUE', 'RegistrationOutcomes'],
  ['jobs-during-offer', "service' = dispatched.service",
    "service' = DrainJobs(dispatched.service, dispatched.cells)", 'NativeOutsideOffer'],
  ['omit-demand', ' /\\ WF_vars(MakeCall)', '', 'NormalService'],
  ['omit-host-checkpoint', ' /\\ WF_vars(HostCheckpoint)', '', 'NormalService'],
  ['lifo-host-checkpoint', 'LET job == Head(s.jobs)\n           rest == [s EXCEPT !.jobs = Tail(@)]',
    'LET job == s.jobs[Len(s.jobs)]\n           rest == [s EXCEPT !.jobs = SubSeq(@, 1, Len(@) - 1)]',
    'CheckpointFIFO'],
  ['reaches-mixed-jobs', 'Probe == "off"', 'Probe == "mixed-jobs"', 'ProbeExcluded'],
  ['reaches-atomic-item-and-error', 'Probe == "off"', 'Probe == "atomic-item-and-error"',
    'AtomicProbeExcluded'],
].map(([fault, find, replace, property]) => ({
  name: 'rejecting-x-two-calls-' + fault,
  file,
  find,
  replace,
  property,
}));
