const fault = (name, property, find, replace, config = 'CompositionAttempt.cfg') => ({
  name, file: 'CompositionAttempt.tla', config, property, find, replace,
});

export default [
  fault('attempt-host-enters-body', 'MemoVisit',
    'IF begun = 0 THEN TargetVisit ELSE <<>>', 'TargetVisit'),
  fault('attempt-omits-dev-entry', 'StrictVisit',
    'ELSE IF dev THEN <<Entry("dev-replay", state)>> ELSE <<>>', 'ELSE <<>>'),
  fault('attempt-skips-equal-dispatch', 'ReducerVisit',
    'LET state == IF input = "eventChange" THEN 1 ELSE 0\n  IN IF ~NeedsBody THEN <<>>',
    'LET state == IF input = "eventChange" THEN 1 ELSE 0\n  IN IF ~NeedsBody \\/ input = "eventSame" THEN <<>>'),
  fault('attempt-reuses-discarded-ticket', 'OnlyCompletedTicket',
    'LET body == Target(recorded)',
    'LET body == IF recorded > 1 /\\ Target(1) # <<>> THEN Target(1) ELSE Target(recorded)'),
  fault('attempt-resume-loses-visit', 'ResumeKeepsVisits',
    '\\/ ((P!Yield \\/ P!Resume) /\\ UNCHANGED window)',
    '\\/ (P!Yield /\\ UNCHANGED window)\n     \\/ (P!Resume /\\ visits\' = [visits EXCEPT ![attempt] = <<>>] /\\ UNCHANGED <<discarded, result, settled>>)',
    'CompositionAttempt.alt.cfg'),
  fault('attempt-restored-batch-adds-frame', 'ReducerVisit',
    '(Site = "event" /\\ state = 0)', '(Site = "event" /\\ state = 0 /\\ input # "eventRestore")',
    'CompositionAttempt.alt.cfg'),
];
