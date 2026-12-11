import callbacks from './iterator-callbacks.mutants.mjs';

const module = 'FlightRecordYieldCallbacks.tla';
export default [
  ...callbacks.map(({ name, config, property, ...edit }) => ({
    ...edit, name: name.replace('iterator-', 'record-yield-'), module,
    property: config ? 'RecordCallbacksCompleted' : 'Record' + property,
    ...(config && { config: 'FlightRecordYieldCallbacks.alt.cfg' }),
  })),
  {
    name: 'record-yield-callbacks-wake-on-definition',
    module,
    file: 'FlightIteratorCallbacks.tla',
    find: 'THEN RecordAt',
    replace: 'THEN RecordAt - 1',
    property: 'RecordBoundary',
  },
  ...['pending', 'deferred', 'late', 'split'].map(route => ({
    name: 'record-yield-callbacks-reach-' + route,
    module,
    file: module,
    find: 'Witness == "off"',
    replace: 'Witness == "' + route + '"',
    property: 'RecordWitness',
  })),
];
