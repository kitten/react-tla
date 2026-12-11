const file = 'FlightOutcomeBlobSlices.tla';
export default [
  { name: 'outcome-blob-slices-swap-close', file, property: 'OwnerOrder',
    find: 'Fault == "off"', replace: 'Fault == "swap close"' },

  ...['forget length', 'forget payload'].map(fault => ({
    name: 'outcome-blob-slices-' + fault.replaceAll(' ', '-'), file, property: 'SlicePrefix',
    find: 'Fault == "off"', replace: 'Fault == "' + fault + '"',
  })),
  ...['length', 'payload', 'definition', 'writer', 'coalesced', 'eof'].map(witness => ({
    name: 'outcome-blob-slices-reaches-' + witness, file, property: 'ExcludeSliceWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
