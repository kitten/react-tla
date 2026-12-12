const file = 'FlightRejectingXCallbacks.tla';

export default [
  {
    name: 'rejecting-x-callbacks-collapse-reserved-cell',
    file,
    find: 'IF fresh THEN 3 + site ELSE key]',
    replace: 'IF fresh THEN 3 + site ELSE IF key = 3 THEN 2 ELSE key]',
    property: 'SiteOutcomes',
  },
  {
    name: 'rejecting-x-callbacks-split-error-reason',
    file,
    find: 'IF n < key THEN cells[n] ELSE "reason"',
    replace: 'IF n < key THEN cells[n] ELSE IF n = key THEN "reason" ELSE "other-reason"',
    property: 'SiteOutcomes',
  },
  {
    name: 'rejecting-x-callbacks-deliver-owed-null-to-a2',
    file,
    find: 'IF Closed THEN Len(cells) + 1 ELSE row + 1',
    replace: 'IF Closed THEN Len(cells) ELSE row + 1',
    property: 'SiteOutcomes',
  },
  {
    name: 'rejecting-x-callbacks-notify-absent-handler',
    file,
    find: 'ELSE IF Matches(i, value)',
    replace: 'ELSE IF TRUE',
    property: 'RegistrationOutcomes',
  },
  {
    name: 'rejecting-x-callbacks-silence-matching-handler',
    file,
    find: 'ELSE IF Matches(i, value)',
    replace: 'ELSE IF FALSE',
    property: 'RegistrationOutcomes',
  },
  {
    name: 'rejecting-x-callbacks-drop-one-alias',
    file,
    find: 'IN IF Len(ordered) = 2',
    replace: 'IN IF Len(ordered) = 2 /\\ Key(ordered[1]) # Key(ordered[2])',
    property: 'NormalService',
  },
  {
    name: 'rejecting-x-callbacks-omit-j1-service',
    file,
    find: ' /\\ WF_vars(RunJ1)',
    replace: '',
    property: 'NormalService',
  },
  {
    name: 'rejecting-x-callbacks-omit-j2-service',
    file,
    find: ' /\\ WF_vars(RunJ2)',
    replace: '',
    property: 'NormalService',
  },
  {
    name: 'rejecting-x-callbacks-reverse-error-wake-order',
    file,
    find: 'Key(woken[1]) > Key(woken[2])',
    replace: 'Key(woken[1]) < Key(woken[2])',
    property: 'ErrorWakeOrder',
  },
  {
    name: 'rejecting-x-callbacks-witness-two-native-error-wakes',
    file,
    find: 'ProbeErrorPair == FALSE',
    replace: 'ProbeErrorPair == TRUE',
    property: 'ExcludeErrorPair',
  },
];
