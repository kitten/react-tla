const file = 'FlightCaptureFamily.tla';

export default [
  ['delay-root', 'Ready', '\\/ ReadRoot', '\\/ (s.eof /\\ ReadRoot)'],
  ['delay-service', 'Ready', '\\/ Serve', '\\/ (s.eof /\\ Serve)'],
  ['delay-root-demand', 'Ready', '\\/ DemandRoot', '\\/ (s.eof /\\ DemandRoot)'],
  ['delay-demand', 'Ready', '\\/ Demand \\/', '\\/ (s.eof /\\ Demand) \\/'],
  ['ledger-paid', 'Wire', '!.debt = @ - Len(s.models)', '!.debt = @ - Len(s.models) - Len(s.ledger)'],
  ['late-model-ahead', 'Wire', '@ \\o s.ledger \\o s.models', '@ \\o s.models \\o s.ledger'],
  ['reuse-wrong-owner', 'Graph', '<<U, Owner[1]>>', '<<U, Owner[2]>>'],
  ['lost-fresh-child', 'Graph', 'THEN {Owner[1]} ELSE {}', 'THEN {} ELSE {}'],
  ['split-alias', 'Roles', 'Resolve(Recipe[i])', 'IF i = 2 THEN 42 ELSE Resolve(Recipe[i])'],
  ['total-uses-foreign-bit', 'Roles', 'Reached(i) \\cap s.bits # {}', 's.bits # {}'],
  ['promise-waits-for-eof', 'Ready', 'IN /\\ CanServe(h)', 'IN /\\ s.eof /\\ CanServe(h)'],
  ['no-fair-service', 'Service', ' /\\ WF_s(Progress)', ''],
].map(([name, property, find, replace]) => ({
  name: 'capture-family-' + name,
  file, property, find, replace,
  ...(property === 'Service' ? { config: 'FlightCaptureFamily.alt.cfg' } : {}),
}));
