export const href = 'https://example.test';
export const first = '$' + 'a'.repeat(1365);
export const last = 'é'.repeat(1366);
export const profiles = {
  one: { first, middle: null },
  distinct: { first, middle: null, last },
  equal: { first, middle: null, last: first },
};

export function fieldSlots(value) {
  return Object.entries(value).map(([key, text]) => {
    const label = text === null ? 'null' : text === first ? 'dollar-text' :
      text === last ? 'unicode-text' : undefined;
    if (label === undefined) throw new Error('Unexpected long-field value at ' + key);
    return [key, label];
  });
}

export function longFieldsRows(record) {
  const two = Object.hasOwn(record, 'last');
  return [
    [0, 72, 'D' + JSON.stringify(href)],
    [1, 120, ''],
    [0, 0, '{"h":null,"sequence":"$1"}'],
    [1, 84, 'item'], [3, 84, first],
    ...(two ? [[4, 84, record.last]] : []),
    [2, 0, two ? '{"first":"$3","middle":null,"last":"$4"}' : '{"first":"$3","middle":null}'],
    [1, 67, '"$2"'],
  ];
}
