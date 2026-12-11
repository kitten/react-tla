import callbacks from './iterator-callbacks.mutants.mjs';

const file = 'FlightRootBlobCallbacks.tla';
export default [
  ...callbacks.filter(edit => !edit.config).map(({ name, property, ...edit }) => ({
    ...edit, name: name.replace('iterator-', 'root-blob-'), module: file, property: 'Blob' + property,
  })),
  {
    name: 'root-blob-callbacks-wake-on-first-item', module: file, file: 'FlightIteratorCallbacks.tla',
    find: 'ELSE IF Focus < Terminal THEN Focus ELSE Terminal',
    replace: 'ELSE IF RootBlobWord THEN 1 ELSE IF Focus < Terminal THEN Focus ELSE Terminal',
    property: 'BlobDelivery',
  },
  {
    name: 'root-blob-callbacks-early-grant', file,
    find: 'granted \\/ r = "direct"', replace: 'granted \\/ r = "direct-def"', property: 'BlobGate',
  },
  {
    name: 'root-blob-callbacks-unserved-reaction', file, config: 'FlightRootBlobCallbacks.alt.cfg',
    find: '/\\ WF_cb(RunReaction)', replace: '', property: 'BlobCompleted',
  },
  ...['blocked-root', 'pending', 'before-result', 'recipe', 'late', 'split'].map(route => ({
    name: 'root-blob-callbacks-reach-' + route, file, find: 'Witness == "off"',
    replace: 'Witness == "' + route + '"', property: 'BlobWitness',
  })),
];
