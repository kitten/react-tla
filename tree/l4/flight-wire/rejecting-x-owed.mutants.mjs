const file = 'FlightRejectingXOwed.tla';

export default [
  {
    name: 'rejecting-x-owed-strand-row',
    file,
    find: 'DriverFault = "strand row"',
    replace: 'TRUE',
    property: 'DispatchBoundary',
  },
  ...['AuditedObservations', 'IssuedDelivery'].map((property) => ({
    name: 'rejecting-x-owed-omit-' + (property === 'IssuedDelivery' ? 'notification' : 'outcome'),
    file,
    find: 'DriverFault = "omit delivery"',
    replace: 'TRUE',
    property,
  })),
  {
    name: 'rejecting-x-owed-omit-demand',
    file,
    find: 'DriverFault # "omit demand"',
    replace: 'FALSE',
    property: 'ProgramCompletes',
  },
  {
    name: 'rejecting-x-owed-assume-empty-dispatch',
    file,
    config: 'FlightRejectingXOwed.alt.cfg',
    find: 'IF EmptyControl THEN DispatchServed ELSE Dispatch',
    replace: 'Dispatch',
    property: 'DispatchBoundary',
  },
];
