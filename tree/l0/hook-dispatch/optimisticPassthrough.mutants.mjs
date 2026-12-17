const file = 'OptimisticPassthrough.tla';
const rebase = 'Rebase(pending, class) == Fold(pending, Offer(class))';
export default [
  {name: 'passthrough-keeps-old-base', file, property: 'Passthrough',
    find: rebase, replace: 'Rebase(pending, class) == Fold(pending, Base(class))'},
  {name: 'passthrough-keeps-old-base-edge', file, config: 'OptimisticPassthrough.alt.cfg', property: 'Passthrough',
    find: rebase, replace: 'Rebase(pending, class) == Fold(pending, Base(class))'},
  {name: 'signed-zero-collapsed', file, property: 'Passthrough',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'Passthrough',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'identity-ignores-passthrough', file, property: 'IdentityRebase',
    find: rebase,
    replace: 'Rebase(pending, class) == IF pending = "keep" THEN Base(class) ELSE Fold(pending, Offer(class))'},
  {name: 'replacement-follows-passthrough', file, property: 'ReplacementRebase',
    find: rebase, replace: 'Rebase(pending, class) == Offer(class)'},
  {name: 'completion-restores-old-base', file, property: 'ReplacementRebase',
    find: 'Complete(class) == Offer(class)', replace: 'Complete(class) == Base(class)'},
  {name: 'equal-drops-replacement', file, property: 'EqualPassthrough',
    find: rebase,
    replace: 'Rebase(pending, class) == IF ObjectIs(Offer(class), Base(class)) THEN Base(class) ELSE Fold(pending, Offer(class))'},
];
