const firstLeaf = '$' + 'a'.repeat(1365);
const secondLeaf = 'é'.repeat(1366);
const thirdLeaf = 'b'.repeat(1366);
export const recordProfiles = {
  'one-record': {
    items: [{ leaf: firstLeaf }], focus: 1, label: 'record-item', fill: 2,
    rows: [[2, 84, firstLeaf], [1, 0, '{"leaf":"$2"}']],
  },
  'adjacent-records': {
    items: [{ x: firstLeaf, y: secondLeaf }, { leaf: thirdLeaf }],
    focus: 2, label: 'record-second', fill: 5,
    rows: [[2, 84, firstLeaf], [3, 84, secondLeaf], [1, 0, '{"x":"$2","y":"$3"}'],
      [4, 84, thirdLeaf], [1, 0, '{"leaf":"$4"}']],
  },
  'record-text': {
    items: [{ leaf: firstLeaf }, 'é'], focus: 1, label: 'record-item', fill: 2,
    rows: [[2, 84, firstLeaf], [1, 0, '{"leaf":"$2"}'], [1, 84, 'é']],
  },
};
