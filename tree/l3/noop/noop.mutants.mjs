export default [
  {
    name: 'retire-original-when-hidden-clone-is-published',
    file: 'NoopContract.tla', module: 'NoopCaller.tla', property: 'CallerIndependent',
    find: 'Retire(next, Protected(s) \\ Protected(next))',
    replace: 'Retire(next, Live(s) \\ Live(next))',
  },
  {
    name: 'keep-hidden-source-after-unmount',
    file: 'NoopContract.tla', module: 'NoopCaller.tla', property: 'RejectInvalid',
    find: 'Retire(next, Protected(s) \\ Protected(next))',
    replace: 'Retire(next, Live(s) \\ Protected(next))',
  },
  {
    name: 'duplicate-child-instead-of-moving-it',
    file: 'NoopContract.tla', property: 'WellFormed',
    find: 'LET ys == Without(xs, x)',
    replace: 'LET ys == xs',
  },
  {
    name: 'remove-edge-but-forget-subtree-retirement',
    file: 'NoopContract.tla', property: 'Lifetime',
    find: 'Retire(Change(s,p,Without(Children(s,p),x)),\n                                Items(Walk(s.nodes,<<x>>,{})))',
    replace: 'Change(s,p,Without(Children(s,p),x))',
  },
  {
    name: 'write-live-value-before-prepare',
    file: 'NoopContract.tla', property: 'Window',
    find: '[] a.op = "update" -> m = "mutation" /\\ s.open /\\ x \\in Live(s)',
    replace: '[] a.op = "update" -> m = "mutation" /\\ x \\in Live(s)',
  },
  {
    name: 'reset-publishes-old-snapshot',
    file: 'NoopContract.tla', property: 'Settled',
    find: '!.published = Image(s.nodes, s.roots)',
    replace: '!.published = s.published',
  },
  {
    name: 'replace-only-first-child',
    file: 'NoopContract.tla', config: 'NoopContract.alt.cfg', property: 'WholeReplacement',
    find: '!.roots = s.pending',
    replace: '!.roots = IF s.pending = <<>> THEN <<>> ELSE <<Head(s.pending)>>',
  },
  {
    name: 'recycle-a-removed-object-id',
    file: 'NoopContract.tla', module: 'NoopCaller.tla', property: 'RejectInvalid',
    find: 'a.op = "create" -> ~s.open /\\ x /= "" /\\ x \\notin Known(s)',
    replace: 'a.op = "create" -> ~s.open /\\ x /= "" /\\ x \\notin Available(s)',
  },
  {
    name: 'limit-imported-calls-to-explorer-alphabet',
    file: 'NoopContract.tla', module: 'NoopCaller.tla', property: 'CallerIndependent',
    find: 'Offer(m, s, a, t) == Allows(m,s,a)',
    replace: 'Offer(m, s, a, t) == (a.op /= "create" \\/ a.x \\in Objects) /\\ Allows(m,s,a)',
  },
];
