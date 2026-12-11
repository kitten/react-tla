import callbacks from './iterator-callbacks.mutants.mjs';

const module = 'FlightReturnCallbacks.tla';
export default [
  ...callbacks.map(({ name, config, property, ...edit }) => ({
    ...edit, name: name.replace('iterator-', 'return-'), module,
    property: config ? 'CompletedCallbacks' : 'Return' + property,
    ...(config && { config: 'FlightReturnCallbacks.alt.cfg' }),
  })),
  {
    name: 'return-callbacks-wake-on-writer',
    module,
    file: 'FlightIteratorCallbacks.tla',
    find: 'THEN CloseAt',
    replace: 'THEN CloseAt - 1',
    property: 'TerminalBoundary',
  },
  ...[['writer', 'NoWriterPendingList'], ['deferred', 'NoDeferredRecipe']].map(([route, property]) => ({
    name: 'return-callbacks-reach-' + route,
    file: module,
    find: 'Witness == "off"',
    replace: 'Witness == "' + route + '"',
    property,
  })),
];
