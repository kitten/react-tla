const file = 'BoundaryActionRoute.tla';

export default [
  {
    name: 'rejection starts the next waiting Action before canceling', file,
    find: `  /\\ stage' = "rejected" /\\ failed' = active /\\ active' = 0
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ UNCHANGED <<path, started, result, read, cursor, target, reason, frame>>`,
    replace: `  /\\ stage' = "rejected" /\\ failed' = active
  /\\ active' = IF waiting = <<>> THEN 0 ELSE Head(waiting)
  /\\ started' = IF waiting = <<>> THEN started ELSE Append(started, <<active', result>>)
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ UNCHANGED <<path, result, read, cursor, target, reason, frame>>`,
    property: 'ActionCohort',
  },
  {
    name: 'the last Action rejection erases the running request id', file,
    find: `stage' = "rejected" /\\ failed' = active /\\ active' = 0`,
    replace: `stage' = "rejected" /\\ failed' = (IF waiting = <<>> THEN 0 ELSE active) /\\ active' = 0`,
    property: 'ActionCohort',
  },
  {
    name: 'Action rejection enters search with a fabricated render read', file,
    find: `  /\\ stage' = "rejected" /\\ failed' = active /\\ active' = 0
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ UNCHANGED <<path, started, result, read, cursor, target, reason, frame>>`,
    replace: `  /\\ stage' = "search" /\\ failed' = active /\\ active' = 0
  /\\ canceled' = waiting /\\ waiting' = <<>>
  /\\ read' = Read(active, ActionError(active)) /\\ cursor' = 1 /\\ reason' = read'.error
  /\\ UNCHANGED <<path, started, result, target, frame>>`,
    property: 'ReadBeforeSearch',
  },
  {
    name: 'a render reads a fulfilled predecessor as if it had rejected', file,
    find: '  /\\ (node = failed \\/ node \\in {canceled[i] : i \\in DOMAIN canceled})',
    replace: '  /\\ node \\in 1..Width',
    property: 'ReadBeforeSearch',
  },
  {
    name: 'a canceled successor throws its own id instead of the shared rejection', file,
    find: "read' = Read(node, ActionError(failed))",
    replace: "read' = Read(node, ActionError(node))",
    property: 'ReadBeforeSearch',
  },
  {
    name: 'an Action render throws a different rejection token', file,
    find: `stage' = "search" /\\ cursor' = 1 /\\ reason' = read'.error`,
    replace: `stage' = "search" /\\ cursor' = 1 /\\ reason' = ActionError(failed + 1)`,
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
    find: `  /\\ stage' = "search" /\\ cursor' = 1 /\\ reason' = read'.error
  /\\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, target, frame>>`,
    replace: `  /\\ stage' = "search" /\\ cursor' = 1 /\\ reason' = read'.error
  /\\ frame' = Frame(<<"empty", 0>>, <<"uncaught", 0>>, reason')
  /\\ UNCHANGED <<path, waiting, active, started, result, failed, canceled, target>>`,
    property: 'PublicationCut',
  },
  {
    name: "route-success-adds-extra-unit", file,
    find: "result' = result + active /\\ active' = 0\n  /\\ UNCHANGED",
    replace: "result' = result + active + 1 /\\ active' = 0\n  /\\ UNCHANGED",
    property: "ActionCohort",
  },
  {
    name: "route-omits-last-rejection", file,
    find: "Succeed \\/ Reject",
    replace: "Succeed \\/ (active # Width /\\ Reject)",
    property: "RoutedFault",
  },
  {
    name: "route-omits-success", file,
    find: "Start \\/ Succeed \\/ Reject",
    replace: "Start \\/ Reject",
    property: "RoutedFault",
  },
  {
    name: "route-omits-canceled-read", file,
    find: "1..Width : ReadRejection(node)",
    replace: "{failed} : ReadRejection(node)",
    property: "RoutedFault",
  },
  {
    name: "route-omits-fault-publication", file,
    find: "\\/ Search \\/ PublishFault",
    replace: "\\/ Search",
    property: "RoutedFault",
  },
  {
    name: "route-omits-success-publication", file,
    find: "\\/ PublishFault \\/ PublishSuccess",
    replace: "\\/ PublishFault",
    property: "RoutedFault",
  },
  {
    name: "route-skips-plain-ancestor", file,
    find: "cursor' = cursor + 1\n                 /\\ reason'",
    replace: "cursor' = cursor + 2\n                 /\\ reason'",
    property: "ReadBeforeSearch",
  },
];
