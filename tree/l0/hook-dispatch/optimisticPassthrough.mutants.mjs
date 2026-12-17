const file = 'OptimisticPassthrough.tla';
const ran = 'RanImpl(class) == ~ObjectIs(Offer(class), Base(class))';
export default [
  {name: 'passthrough-always-runs', file, property: 'Passthrough',
    find: ran,
    replace: 'RanImpl(class) == TRUE'},
  {name: 'passthrough-always-runs-edge', file, config: 'OptimisticPassthrough.alt.cfg', property: 'Passthrough',
    find: ran,
    replace: 'RanImpl(class) == TRUE'},
  {name: 'signed-zero-collapsed', file, property: 'Passthrough',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'Passthrough',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'identity-ignores-passthrough', file, property: 'IdentityRebase',
    find: 'IF pending = "replace" THEN "nine" ELSE IF RanImpl(class) THEN Offer(class) ELSE Base(class)',
    replace: 'IF pending = "replace" THEN "nine" ELSE Base(class)'},
  {name: 'replacement-follows-passthrough', file, property: 'ReplacementRebase',
    find: 'IF pending = "replace" THEN "nine" ELSE IF RanImpl(class) THEN Offer(class) ELSE Base(class)',
    replace: 'IF pending = "replace" THEN Offer(class) ELSE IF RanImpl(class) THEN Offer(class) ELSE Base(class)'},
];
