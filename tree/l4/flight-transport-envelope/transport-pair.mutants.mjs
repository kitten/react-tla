const file = 'FlightTransportPair.tla';
export default [
  { name: 'transport-pair-promote-unpaid', file,
    find: 'Len(StreamResults(cut)) = program', replace: 'cut.answer # "none"',
    property: 'ProgramCertificate' },
  { name: 'transport-pair-ignore-terminal', file,
    find: 'StreamResults(a) = StreamResults(b)', replace: 'a.units = b.units',
    property: 'ComparisonCertificate' },
  { name: 'transport-pair-ignore-ordinary', file,
    find: 'a.ordinary = b.ordinary /\\ StreamResults(a) = StreamResults(b)',
    replace: 'StreamResults(a) = StreamResults(b)', property: 'ComparisonCertificate' },
  { name: 'transport-pair-ignore-items', file,
    find: 'StreamResults(a) = StreamResults(b)', replace: 'a.answer = b.answer',
    property: 'ComparisonCertificate' },
  { name: 'transport-pair-drop-items', file,
    find: 'cut.units \\o (IF', replace: '(IF',
    property: 'ProgramCertificate' },
];
