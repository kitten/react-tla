const file = 'FlightScalarIndependence.tla';
const alt = 'FlightScalarIndependence.alt.cfg';
export default [
  { name: 'scalar-independence-peeks-key', file,
    find: '/\\ Fault = "peek" =>', replace: '/\\ TRUE =>', property: 'GuardsAgree' },
  { name: 'scalar-independence-orders-by-key', file, config: alt,
    find: 'IF Fault = "keyorder" THEN ByKey', replace: 'IF TRUE THEN ByKey', property: 'Lockstep' },
  { name: 'scalar-independence-merges-contents', file,
    find: '(IF Fault = "collapse" THEN', replace: '(IF TRUE THEN', property: 'DistinguishPreserved' },
  { name: 'scalar-independence-drops-one-content', file,
    find: 't.t = "val" /\\ Fault = "dropone" /\\ t.c = 1', replace: 't.t = "val" /\\ t.c = 1',
    property: 'ViolationPreserved' },
  { name: 'scalar-independence-aliases-equal-epochs', file,
    find: 'IF Fault = "epochalias" THEN FirstEq(in, s) ELSE s', replace: 'FirstEq(in, s)',
    property: 'CompletedAgrees' },
  { name: 'scalar-independence-drops-late-fill', file, config: alt,
    find: '/\\ Fault # "lateplaceholder"', replace: '/\\ FALSE', property: 'CompletedAgrees' },
];
