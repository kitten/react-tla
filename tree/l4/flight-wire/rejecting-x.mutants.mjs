const file = 'FlightRejectingX.tla';
export default [
  { name: 'rejecting-x-closed-growth', file, config: 'FlightRejectingX.alt.cfg',
    find: 'grow == ~x.closed \\/ Fault = "closed growth"', replace: 'grow == TRUE', property: 'Storage' },
  { name: 'rejecting-x-split-reason', file,
    find: 'IF Fault = "split reason" /\\ k > T', replace: 'IF k > T', property: 'Observations' },
  { name: 'rejecting-x-early-witness', file,
    find: 'CASE WitnessKind = "early"', replace: 'CASE TRUE', property: 'ExcludeWitness' },
];
