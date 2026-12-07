const file = 'FlightSurplusNextInduction.tla';
const next = 'FlightSurplusNext.tla';
const alt = 'FlightSurplusNextInduction.alt.cfg';
// LLP 0155 B13. The tree cfg is the record writer, the alternate cfg the
// text writer; both have one record item and three calls. The fault breaks
// the step from SurplusInd; each control drops one conjunct of SurplusInd
// and finds a state of the domain that breaks a B10 law.
export default [
  { name: 'surplus-ind-fast-path-advance', file: next, module: file,
    find: "/\\ cr' = cr \\* fast path: no cursor advance", replace: "/\\ cr' = cr + 1",
    property: 'SurplusInd' },
  { name: 'surplus-ind-fast-path-advance-alt', file: next, module: file, config: alt,
    find: "/\\ cr' = cr \\* fast path: no cursor advance", replace: "/\\ cr' = cr + 1",
    property: 'SurplusInd' },
  { name: 'surplus-ind-late-read-past-terminal', file,
    find: '/\\ k <= cr /\\ k >= M + 2 => s.early', replace: '/\\ TRUE', property: 'SafetyLaws' },
  { name: 'surplus-ind-extra-tag-free', file, config: alt,
    find: 'ELSE IF c = M THEN {"close", "early"} ELSE {"early"})',
    replace: 'ELSE IF c = M THEN {"close", "early"} ELSE Bys)', property: 'SafetyLaws' },
];
