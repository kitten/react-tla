const file = 'ContextObjectIs.tla';
const revised = 'RevisedImpl(class) == ~ObjectIs(Offer(class), Base(class))';
export default [
  {name: 'equal-revises-reading', file, property: 'UnchangedConsumer',
    find: revised,
    replace: 'RevisedImpl(class) == TRUE'},
  {name: 'equal-revises-reading-edge', file, config: 'ContextObjectIs.alt.cfg', property: 'UnchangedConsumer',
    find: revised,
    replace: 'RevisedImpl(class) == TRUE'},
  {name: 'signed-zero-collapsed', file, property: 'ChangedConsumer',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'UnchangedConsumer',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'changed-keeps-base', file, property: 'ChangedConsumer',
    find: 'IF RevisedImpl(class) THEN Offer(class) ELSE Base(class)',
    replace: 'Base(class)'},
  {name: 'stale-signed-zero', file, property: 'ValueRead',
    find: 'IF RevisedImpl(class) THEN Offer(class) ELSE Base(class)',
    replace: 'IF class = "negPos" THEN Base(class) ELSE Offer(class)'},
];
