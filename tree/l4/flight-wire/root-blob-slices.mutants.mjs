const file = 'FlightRootBlobSlices.tla';

export default [
  { name: 'root-blob-slices-owner-before-definitions', file, property: 'Publication',
    find: 'Fault == "off"', replace: 'Fault == "owner first"' },
  { name: 'root-blob-slices-early-grant', file, property: 'SlicePrefix',
    find: 'Fault == "off"', replace: 'Fault == "early grant"' },
  { name: 'root-blob-slices-forget-length', file, config: 'FlightRootBlobSlices.alt.cfg',
    property: 'SlicePrefix', find: 'Fault == "off"', replace: 'Fault == "forget length"' },
  ...['length-digit', 'binary-interior', 'coalesced', 'C-before-grant',
    'result-before-grant', 'grant-before-result', 'eof'].map(witness => ({
    name: 'root-blob-slices-witness-' + witness, file, property: 'ExcludeSliceWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
