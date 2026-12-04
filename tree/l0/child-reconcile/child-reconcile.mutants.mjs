const model = (name, property, find, replace) =>
  ({ name: 'child-reconcile-' + name, property, file: 'ChildReconcile.tla', find, replace });
const contract = (name, property, replacement, config) => ({
  name: 'child-reconcile-public-' + name, property, file: 'ChildReconcileContract.tla', config,
  find: "Offer(e) == Allows(e) /\\ observation' = e",
  replace: "Offer(e) == Allows(e) /\\ observation' = " + replacement,
});

export default [
  model('skip-moves', 'OrderRefines',
    'matches[i] = 0 \\/ (\\E j \\in 1..(i-1): matches[j] > matches[i])', 'matches[i] = 0'),
  model('remount-every-match', 'ContinuityRefines', 'IndexOf(old, requested[i])', '0'),
  model('omit-deletion-notice', 'RemovalRefines',
    'Contract!Lifetimes(SelectSeq(before, LAMBDA c: c[2] \\in stale))', '<<>>'),
  contract('ignore-request-order', 'PublicOrder',
    '[e EXCEPT !.visible = IF Len(e.visible) = 4 THEN [i \\in 1..4 |-> e.visible[5-i]] ELSE e.visible]',
    'ChildReconcileContract.alt.cfg'),
  contract('reuse-by-position', 'PublicContinuity',
    '[e EXCEPT !.visible = IF Len(e.visible) = Len(e.before) THEN ' +
    '[i \\in Indices(e.visible) |-> <<e.visible[i][1], e.before[i][2]>>] ELSE e.visible]'),
  contract('drop-cleanup', 'PublicRemoval', '[e EXCEPT !.ended = <<>>]'),
];
