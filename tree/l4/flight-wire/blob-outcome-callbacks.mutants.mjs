import callbacks from './iterator-callbacks.mutants.mjs';

const module = 'FlightBlobOutcomeCallbacks.tla';
const file = 'FlightIteratorCallbacks.tla';
export default [
  ...callbacks.map(({ name, config, property, ...edit }) => ({
    ...edit, name: name.replace('iterator-', 'blob-outcome-'), module,
    ...(name.endsWith('wrong-argument') && { replace: '[] OTHER -> <<<<id, <<Focus = Terminal, IF Focus = 1 THEN "U" ELSE "Y">>>>>>' }),
    property: config ? 'BlobCallbacksCompleted' : 'Blob' + property,
    ...(config && { config: 'FlightBlobOutcomeCallbacks.alt.cfg' }),
  })),
  ...[
    ['on-definition', 'ModelAt - 1'],
    ['on-other-model', 'BlobAt(<<IF Focus = 1 THEN "U" ELSE "Y", BlobDefs + 1>>)'],
    ['on-write', 'BlobWriteAt'],
  ].map(([name, cut]) => ({
    name: 'blob-outcome-callbacks-' + name, module, file,
    find: 'CanInitialize(n) == n >= ModelAt',
    replace: 'CanInitialize(n) == n >= (IF BlobWord THEN ' + cut + ' ELSE 0)',
    property: 'BlobBoundary',
  })),
  ...['blocked-list', 'model-unparsed', 'late', 'split'].map(route => ({
    name: 'blob-outcome-callbacks-reach-' + route, module, file: module,
    find: 'Witness == "off"', replace: 'Witness == "' + route + '"',
    property: 'BlobWitness',
  })),
];
