const local = (name, property, find, replace) => ({
  name: 'error-boundaries-' + name, property, file: 'ErrorBoundaries.tla', find, replace,
});
const publicRule = (name, property, kind, damaged, config) => ({
  name: 'error-boundaries-public-' + name, property, file: 'ErrorBoundariesContract.tla', config,
  find: "Offer(e) == Allows(e) /\\ observation' = e",
  replace: "Offer(e) == Allows(e) /\\ observation' = IF e.kind = " + JSON.stringify(kind) +
    " THEN " + damaged + " ELSE e",
});

export default [
  publicRule('allow-outer-to-steal-error', 'PublicFault', 'fault',
    'IF (IF Len(e.args[1]) = 4 THEN e.args[1][4] = "handles" ELSE FALSE) THEN ' +
      '[e EXCEPT !.args[2] = <<<<"fallback", 4>>>>, !.args[3] = <<"caught", 4>>] ELSE e',
    'ErrorBoundariesContract.alt.cfg'),
  publicRule('allow-fallback-on-successful-retry', 'PublicRecovery', 'recovered', '[e EXCEPT !.args[2] = <<<<"fallback", 1>>>>]'),
  publicRule('allow-stale-fallback-after-key-change', 'PublicReset', 'reset', '[e EXCEPT !.args[4] = e.args[2]]'),
  { ...local('bypass-nearest-boundary', 'NearestCapture', 'i <= j', 'i >= j'),
    file: 'ErrorBoundariesContract.tla', module: 'ErrorBoundaries.tla' },
  local('restart-capture-at-failing-boundary', 'EscapeStartsOutside',
    '!.start = s.target + 1', '!.start = s.target'),
  local('carry-capture-into-root-retry', 'RetryFromStart',
    '!.start = 1, !.target = 0, !.retried = TRUE', '!.start = @, !.target = s.target, !.retried = TRUE'),
  local('publish-at-capture', 'NoEarlyPublication',
    '!.target = Select, !.last = "capture"', '!.target = Select, !.last = "capture", !.view = <<"fallback", Select>>'),
  local('publish-before-retrying', 'RetryBeforePublication',
    '(~s.retry \\/ s.retried)', 'TRUE'),
  local('retry-after-second-failure', 'RetryOnlyOnce',
    's.retry /\\ ~s.retried', 's.retry'),
  local('report-handled-error-as-uncaught', 'FailureRefines',
    'ELSE <<"caught", s.target>>', 'ELSE <<"uncaught", 0>>'),
  local('drop-recoverable-report', 'RecoveryRefines',
    '!.report = <<"recoverable", 0>>', '!.report = <<>>'),
];
