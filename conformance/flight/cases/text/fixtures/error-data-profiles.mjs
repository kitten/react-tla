const row = (id, value) => `${id}:${JSON.stringify(value)}\n`;
export const kept = 'file:///flight-error-kept.js';
export const dropped = 'file:///flight-error-dropped.js';
export const pear = 'p🍐ar';

function info(message, name = 'Error', env = 'Fixture') {
  return { name, message, stack: [['kept', kept, 7, 11, 0, 0, false]], env };
}

export function profiles(dev) {
  const z = id => dev ? '$Z' + id : '$Z';
  const p = id => row(id, info(pear));
  const metadata = dev ? [
    row(1, { fruit: 'pear' }),
    row(3, info('inner')),
    row(2, ['$Z3', '$2:0']),
    row(4, { ...info('', 'HarvestError', 'Orchard'), cause: '$$1', errors: '$$2' }),
  ] : [];
  const cause = { fruit: 'pear' };
  const aggregate = { aggregate: z(4), again: '$0:aggregate', inner: dev ? '$2:0' : '$Z' };
  return {
    root: { rows: [...dev ? [p(1)] : [], row(0, z(1))], partition: [1] },
    homed: {
      rows: [...dev ? [p(1), p(2)] : [],
        row(0, { a: z(1), b: z(2), sites: ['$0:b', '$0:a', '$0:a'] })],
      partition: [1, 2, 2, 1, 1],
    },
    aggregate: {
      rows: [...metadata, row(0, { ...aggregate, cause: dev ? '$1' : cause })],
      partition: dev ? [1, 1, 2, 2, 2, 3, 3] : [1, 1, 2, 3],
    },
    causeFirst: {
      rows: [...metadata, row(0, { cause, ...aggregate })],
      partition: dev ? [1, 1, 2, 2, 2, 3, 4] : [1, 1, 2, 3],
    },
    unhomed: {
      rows: [...dev ? [p(1), p(2), p(3)] : [],
        row(0, { 'a:b': z(1), 'c:d': z(2), home: z(3), alias: '$0:home' })],
      partition: [1, 2, 3, 3],
    },
  };
}
