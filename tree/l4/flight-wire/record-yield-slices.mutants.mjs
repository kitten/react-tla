const file = 'FlightRecordYieldSlices.tla';
export default [
  { name: 'record-yield-slice-forget-header', file, property: 'SlicePrefix',
    find: 'Fault == "off"', replace: 'Fault == "forget header"' },
  ...['header', 'payload', 'return-payload', 'coalesced', 'complete'].map(witness => ({
    name: 'record-yield-slice-reaches-' + witness, file, property: 'ExcludeSliceWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
