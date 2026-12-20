const leaves = [undefined, -0, '$é'];
const wireLeaves = ['$undefined', '$-0', '$$é'];

function profile(self, shape) {
  const outline = self ? '1:' : '0:';
  const aPath = self ? '$1:0' : '$0:a';
  const bPath = '$0:b';
  const record = { x: 7 };
  const inputs = shape === 'identity' ?
    (self ? [record, record, aPath] : [aPath, bPath, aPath]) :
    shape === 'leaves' ? wireLeaves : [];
  const prefix = !self && shape === 'identity' ? { a: record, b: record } : {};
  const tail = self && shape === 'identity' ? { a: aPath } : {};
  const root = { ...prefix, sequence: self ? '$i1' : inputs, alias: '$0:sequence', ...tail };
  const rows = [
    ...(self ? [outline + JSON.stringify(inputs) + '\n'] : []),
    '0:' + JSON.stringify(root) + '\n',
  ].map(row => Buffer.from(row));

  return {
    self, shape, rows,
    name: (self ? 'self-' : 'distinct-') + shape,
    author() {
      const a = { x: 7 };
      const b = { x: 7 };
      const yields = shape === 'identity' ? [a, b, a] : shape === 'leaves' ? leaves : [];
      const doneValue = 'UNENCODED_SYNC_RETURN';
      const calls = [];
      let i = 0;
      const iterator = {
        [Symbol.iterator]() {
          calls.push('iterator');
          return this;
        },
        next() {
          calls.push('next');
          if (i < yields.length) return { done: false, value: yields[i++] };
          return { done: true, value: doneValue };
        },
      };
      const sequence = self ? iterator : {
        [Symbol.iterator]() {
          calls.push('factory');
          return iterator;
        },
      };
      return {
        root: {
          ...(!self && shape === 'identity' ? { a, b } : {}),
          sequence, alias: sequence,
          ...(self && shape === 'identity' ? { a } : {}),
        },
        calls,
        expectedCalls: [self ? 'iterator' : 'factory', 'iterator', ...Array(yields.length + 1).fill('next')],
      };
    },
  };
}

export const profiles = [true, false].flatMap(self => ['empty', 'leaves', 'identity'].map(shape => profile(self, shape)));
export { leaves };
