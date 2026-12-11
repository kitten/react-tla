const file = 'FlightMixedIteratorSlices.tla';
export default [
  ...['swap writer', 'forget length', 'dispatch empty early'].map(fault => ({
    name: 'mixed-slices-' + fault.replaceAll(' ', '-'), file, property: 'SlicePrefix',
    find: 'Fault == "off"', replace: 'Fault == "' + fault + '"',
  })),
  ...['x', 'X'].flatMap(profile =>
    [...['start', 'item', 'stop'].flatMap(role => [1, 2].map(h => [role, h])),
      ['coalesced', 0], ['eof', 0], ...(profile === 'x' ? [['empty-comma', 0], ['utf8', 0]] : [])]
      .map(([role, h]) => ({
        name: 'mixed-slices-' + (profile === 'x' ? 'single' : 'repeatable') + '-reaches-' + role + (h || ''),
        file, property: 'ExcludeWitness',
        find: 'Witness == <<"off", 0>>',
        replace: 'Witness == IF profile = "' + profile + '" THEN <<"' + role + '", ' + h + '>> ELSE <<"off", 0>>',
      }))),
];
