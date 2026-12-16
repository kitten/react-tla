const local = (name, property, find, replace) => ({
  name: `transitions-${name}`, property, file: 'Transitions.tla', find, replace,
});

const offer = "Offer(e) == Allows(e) /\\ observation' = e";
const rules = {
  Scope: 'ScopeEvent', Pending: 'PendingEvent', Optimistic: 'OptimisticEvent',
  Deferred: 'DeferredEvent', ActionOrder: 'StartEvent', ActionView: 'ViewEvent',
  ActionFailure: 'FailureEvent',
};
const publicWithout = (name, rule) => ({
  name: `transitions-public-${name}`, property: `Public${rule}`, file: '../../../public/contracts/TransitionsContract.tla',
  find: offer,
  replace: `Offer(e) == ${Object.entries(rules).filter(([key]) => key !== rule)
    .map(([, predicate]) => `/\\ ${predicate}(e)`).join(' ')} /\\ observation' = e`,
});

export default [
  local('inherit-scope-after-return', 'ScopedMarking', 'scope > 0, scope > 0>>', 'scope > 0, TRUE>>'),
  local('forget-second-member', 'GroupAccounting', '!.count = @ + 1', '!.count = 1'),
  local('clear-on-first-finish', 'NoPrematureClear', 'IF group.count = 0 THEN {} ELSE group.started',
    'IF group.waiting = group.started THEN group.started ELSE {}'),
  local('rebase-against-previous-base', 'OptimisticRebase', 'Public!AddChanges(base, deltas)',
    'Public!AddChanges(optimistic.base, deltas)'),
  local('show-latest-on-urgent', 'DeferredPublication', '"urgent" -> deferred.shown', '"urgent" -> input'),
  local('start-newest-first', 'SerialActions', 'Head(actions.waiting), actions.result',
    'actions.waiting[Len(actions.waiting)], actions.result'),
  local('publish-intermediate-action-result', 'ActionPublication',
    'IF pending THEN actions.shown ELSE actions.result', 'actions.result'),
  local('retain-waiters-after-rejection', 'FailureStopsActions', '!.waiting = <<>>]', '!.waiting = @]'),
  publicWithout('defer-callback-or-leak-marking', 'Scope'),
  publicWithout('clear-while-unfinished', 'Pending'),
  publicWithout('ignore-optimistic-fold', 'Optimistic'),
  publicWithout('ignore-stale-display', 'Deferred'),
  publicWithout('accept-out-of-order-start', 'ActionOrder'),
  publicWithout('show-intermediate-result', 'ActionView'),
  publicWithout('continue-after-rejection', 'ActionFailure'),
  {
    name: 'transitions-public-truncate-third-participant', property: 'PublicPending',
    file: '../../../public/contracts/TransitionsContract.tla', config: 'TransitionsContract.alt.cfg', find: offer,
    replace: `Offer(e) == Allows(e) /\\ observation' =
      IF e.kind = "pending" THEN [e EXCEPT !.args[3] = @ \\cap {1, 2, 4}] ELSE e`,
  },
];
