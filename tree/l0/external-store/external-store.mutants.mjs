const contract = '../../../public/contracts/ExternalStoreContract.tla';
const leaf = 'ExternalStore.tla';
const publicMutant = (name, property, rule, alternate = false) => ({
  name, file: contract, property,
  ...(alternate ? { config: 'ExternalStoreContract.alt.cfg' } : {}),
  find: 'Offer(event) == Allows(event) /\\ observation\' = event',
  replace: `Offer(event) == ${['GoodRead', 'GoodListen', 'GoodNotify', 'GoodRefresh', 'GoodReview']
    .filter(op => op !== rule).map(op => `${op}(event)`).join(' /\\ ')} /\\ observation' = event`,
});
const plant = (name, property, find, replace) => ({ name, file: leaf, property, find, replace });

export default [
  publicMutant('external-public-cache-read', 'PublicRead', 'GoodRead'),
  publicMutant('external-public-retain-old-subscription', 'PublicListen', 'GoodListen'),
  publicMutant('external-public-drop-notification', 'PublicNotify', 'GoodNotify'),
  publicMutant('external-public-drop-gap-repair', 'PublicRefresh', 'GoodRefresh'),
  publicMutant('external-public-approve-stale', 'PublicReview', 'GoodReview', true),
  plant('external-stale-read', 'SnapshotRead', "observation' = Reading(value, value)",
    "observation' = Reading(value, IF cell.comparison = Unset THEN value ELSE cell.comparison)"),
  plant('external-leak-subscription', 'SubscriptionLifecycle', 'IF old # desired THEN old ELSE NoSubscription,',
    'NoSubscription,'),
  plant('external-always-request', 'NotificationRequests', 'live = Unreadable \\/ cell.comparison # live)', 'TRUE)'),
  plant('external-skip-gap-repair', 'RefreshRequests', 'live = Unreadable \\/ cell.candidate # live)\n                     ELSE Idle', 'FALSE)\n                     ELSE Idle'),
  plant('external-approve-stale-candidate', 'ReviewRejectsStale',
    'retry == cell.registered /\\ (live = Unreadable \\/ cell.candidate # live)', 'retry == FALSE'),
  plant('external-publish-rejected', 'RejectedCandidateNotPublished',
    'cell.stage = "ready" \\/ (cell.stage', 'cell.stage \\in {"ready", "rejected"} \\/ (cell.stage'),
  plant('external-forget-mount-validation', 'RegistrationMatches',
    '!.registered = lane = "yielding" /\\ changed', '!.registered = FALSE'),
];
