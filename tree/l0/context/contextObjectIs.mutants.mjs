const file = 'ContextObjectIs.tla';
const ran = 'RanImpl(class) == ~ObjectIs(Offer(class), Base(class))';
export default [
  {name: 'equal-still-runs', file, property: 'UnchangedConsumer',
    find: ran,
    replace: 'RanImpl(class) == TRUE'},
  {name: 'equal-still-runs-edge', file, config: 'ContextObjectIs.alt.cfg', property: 'UnchangedConsumer',
    find: ran,
    replace: 'RanImpl(class) == TRUE'},
  {name: 'signed-zero-collapsed', file, property: 'ChangedConsumer',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'UnchangedConsumer',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'changed-keeps-base', file, property: 'ChangedConsumer',
    find: 'IF RanImpl(class) THEN Offer(class) ELSE Base(class)',
    replace: 'Base(class)'},
];
