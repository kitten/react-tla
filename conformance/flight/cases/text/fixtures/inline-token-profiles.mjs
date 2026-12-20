// Keep wire tokens independent of Flight and the authored observation.
const escapedText = '$undefined\n"\\🍐\ud800';
const escapedToken = JSON.stringify('$' + escapedText);
const leaves = [
  ['nil', null, 'null'],
  ['no', false, 'false'],
  ['yes', true, 'true'],
  ['finite', -1.25e-7, '-1.25e-7'],
  ['zero', 0, '0'],
  ['minusZero', -0, '"$-0"'],
  ['notNumber', NaN, '"$NaN"'],
  ['positiveInfinity', Infinity, '"$Infinity"'],
  ['negativeInfinity', -Infinity, '"$-Infinity"'],
  ['unset', undefined, '"$undefined"'],
  ['dollar', '$', '"$$"'],
  ['text', escapedText, escapedToken],
  ['integer', -900719925474099312345n, '"$n-900719925474099312345"'],
];
const row = (id, json) => Buffer.from(id + ':' + json + '\n');
const record = Object.fromEntries(leaves.map(([key, value]) => [key, value]));
const array = leaves.map(([, value]) => value);
const recordJSON = leaves.map(([key, , token]) => JSON.stringify(key) + ':' + token).join(',');
const arrayJSON = leaves.map(([, , token]) => token).join(',');
const projectedRecord = { ...record };
delete projectedRecord.unset;

export const profiles = [
  ...leaves.map(([name, value, token]) => ({
    name, author: () => value, rows: [row(0, token)], expected: value,
  })),
  {
    name: 'nested-record-array',
    author: () => [{ ...record }, [...array]],
    rows: [row(0, '[{' + recordJSON + '},[' + arrayJSON + ']]')],
    expected: [projectedRecord, array],
  },
  {
    name: 'promise-undefined',
    author: promise => ({ text: record.text, missing: undefined, future: promise }),
    rows: [row(0, '{"text":' + escapedToken + ',"missing":"$undefined","future":"$@1"}'),
      row(1, '"$undefined"')],
    expected: {text: record.text},
    promise: true,
  },
];
