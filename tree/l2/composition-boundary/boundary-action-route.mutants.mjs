const file = 'BoundaryActionRoute.tla';

export default [
  {
    name: 'rejection starts the next waiting Action before canceling', file,
    find: `  /\\ stage' = "rejected" /\\ failed' = active /\\ active' = 0
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ UNCHANGED <<path, started, result, cursor, target, reason, frame>>`,
    replace: `  /\\ stage' = "rejected" /\\ failed' = active
  /\\ active' = IF waiting = <<>> THEN 0 ELSE Head(waiting)
  /\\ started' = IF waiting = <<>> THEN started ELSE Append(started, <<active', result>>)
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ UNCHANGED <<path, result, cursor, target, reason, frame>>`,
    property: 'ActionCohort',
  },
  {
    name: 'an Action render throws a different rejection token', file,
    find: "reason' = ActionError(failed)",
    replace: "reason' = ActionError(failed + 1)",
    property: 'RoutedFault',
  },
  {
    name: 'capture reports uncaught before searching the fourth ancestor', file,
    config: 'BoundaryActionRoute.alt.cfg',
    find: 'IF cursor > Len(path)',
    replace: 'IF cursor > Len(path) \\/ cursor = 4',
    property: 'RoutedFault',
  },
  {
    name: 'reading an Action rejection publishes before handler selection', file,
    find: `  /\\ stage' = "search" /\\ cursor' = 1 /\\ reason' = ActionError(failed)
  /\\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, target, frame>>`,
    replace: `  /\\ stage' = "search" /\\ cursor' = 1 /\\ reason' = ActionError(failed)
  /\\ frame' = Frame(<<"empty", 0>>, <<"uncaught", 0>>, reason')
  /\\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, target>>`,
    property: 'PublicationCut',
  },
];
