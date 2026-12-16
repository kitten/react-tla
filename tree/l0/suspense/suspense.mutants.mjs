const model = (name, property, find, replace) => ({
  name, property, file: 'Suspense.tla', find, replace,
});
const offer = "Offer(e) == Allows(e) /\\ observation' = e";
const publicModel = (name, property, change, alternate = false) => ({
  name, property, file: '../../../public/contracts/SuspenseContract.tla', find: offer,
  replace: `Offer(e) == ${change}`,
  ...(alternate ? { config: 'SuspenseContract.alt.cfg' } : {}),
});

export default [
  publicModel('suspense-public-publish-on-settlement', 'PublicWait',
    "/\\ FirstFallback(e) /\\ RetainedFallback(e) /\\ Reveal(e) /\\ observation' = e"),
  publicModel('suspense-public-mount-unfinished-content', 'PublicFirstFallback',
    "/\\ Quiet(e) /\\ RetainedFallback(e) /\\ Reveal(e) /\\ observation' = e"),
  publicModel('suspense-public-drop-hidden-state', 'PublicRetainedFallback',
    "/\\ Quiet(e) /\\ FirstFallback(e) /\\ Reveal(e) /\\ observation' = e"),
  publicModel('suspense-public-truncate-content-identity', 'PublicReveal',
    "Allows(e) /\\ observation' = IF e.kind = \"content\" /\\ e.identity \\notin {1, 2} THEN [e EXCEPT !.after = Content(1)] ELSE e",
    true),
  model('suspense-publish-during-capture', 'CaptureNotPublication',
    'Record("suspend", screen, FALSE, 0)', 'Record("suspend", Public!Placeholder(screen), FALSE, 0)'),
  model('suspense-commit-unmounted-primary', 'FirstFallbackHasNoPrimary',
    'Record("fallback", Public!Placeholder(screen), FALSE, 0)',
    'Record("fallback", IF screen = Public!Empty THEN Public!Content(1) ELSE Public!Placeholder(screen), FALSE, 0)'),
  model('suspense-leave-primary-visible', 'FallbackHides',
    'Record("fallback", Public!Placeholder(screen), FALSE, 0)', 'Record("fallback", screen, FALSE, 0)'),
  model('suspense-drop-root-ping', 'PingDelivery', 'pingSent == ping', 'pingSent == FALSE'),
  model('suspense-drop-boundary-retry', 'RetryDelivery', 'retrySent == retry', 'retrySent == FALSE'),
  model('suspense-ignore-retry-signal', 'RequestedAfterSignal',
    '!.requested = @ \\/ retrySent \\/ (pingSent /\\ captured)',
    '!.requested = @ \\/ (pingSent /\\ captured)'),
  model('suspense-commit-captured-work', 'NoUnfinishedReveal',
    'CommitContent(id) ==\n  /\\ work.phase = "render"', 'CommitContent(id) ==\n  /\\ work.phase \\in {"render", "captured"}'),
];
