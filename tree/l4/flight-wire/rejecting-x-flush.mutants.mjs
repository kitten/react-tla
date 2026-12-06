const file = 'FlightRejectingXFlush.tla';
const alt = 'FlightRejectingXFlush.alt.cfg';
export default [
  { name: 'rejecting-x-flush-residue-dropped', file,
    find: 'IF Fault = "dropresidue" THEN <<>> ELSE kept', replace: '<<>>', property: 'WireShape' },
  { name: 'rejecting-x-flush-error-first', file,
    find: 'IF Fault = "errfirst" THEN err \\o sub', replace: 'IF TRUE THEN err \\o sub', property: 'OwedMatchesClient' },
  { name: 'rejecting-x-flush-closed-guard', file,
    find: 'IF Fault = "closedguard" /\\ closed THEN', replace: 'IF closed THEN', property: 'Storage' },
  { name: 'rejecting-x-flush-fast-advance', file,
    find: 'IF Fault = "fastadvance" THEN [cur', replace: 'IF TRUE THEN [cur', property: 'ObservationLaw' },
  { name: 'rejecting-x-flush-stale-index', file, config: alt,
    find: 'IF Fault = "stalew" THEN wi - 1', replace: 'IF TRUE THEN wi - 1', property: 'PreservedWithoutOwed' },
  { name: 'rejecting-x-flush-owed-early', file, config: alt,
    find: 'Stops(len) == IF Accepting THEN {0}', replace: 'Stops(len) == IF FALSE THEN {0}', property: 'NoEarlyRejection' },
  { name: 'rejecting-x-flush-owed-late', file, config: alt,
    find: 'Stops(len) == IF Accepting THEN {0}', replace: 'Stops(len) == IF FALSE THEN {0}', property: 'NoItemAfterRejection' },
];
