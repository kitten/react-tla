const file = 'FlightTextYieldSlices.tla';
export default [
  ...['forget header', 'early empty', 'swallow lookahead'].map(fault => ({
    name: 'text-yield-slice-' + fault.replaceAll(' ', '-'), file, property: 'SlicePrefix',
    find: 'Fault == "off"', replace: 'Fault == "' + fault + '"',
  })),
  ...['header', 'item-payload', 'return-payload', 'empty-without-successor',
    'empty-before-writer', 'empty-before-definition', 'coalesced', 'complete'].map(witness => ({
    name: 'text-yield-slice-reaches-' + witness, file, property: 'ExcludeSliceWitness',
    find: 'Witness == "off"', replace: 'Witness == "' + witness + '"',
  })),
];
