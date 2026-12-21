const fault = (name, property, find, replace) => ({
  name, file: 'HydrationOwnership.tla', property, find, replace,
});
export default [
  fault('ownership-relabel-local-version', 'MarkupAgreement', '/\\ localVersion = 0\n  /\\ retained = FALSE', '/\\ localVersion = 1\n  /\\ retained = FALSE'),
  fault('ownership-wrong-live-label', 'MarkupAgreement', 'ELSE "three"\nFirstText', 'ELSE "two"\nFirstText'),
  fault('ownership-overwrite-hydration', 'MarkupAgreement', 'Append(commits, "later")', '<<"later">>'),
  fault('ownership-trust-local-counter', 'MarkupAgreement', "retained' = (shell = first)", "retained' = (serverVersion = localVersion)"),
  fault('ownership-skip-refresh', 'MarkupAgreement', 'Append(commits, initial)', 'commits'),
  fault('ownership-drop-recovery-report', 'MarkupAgreement', "recovered' = IF retained' THEN 0 ELSE 1", "recovered' = 0"),
  fault('ownership-commit-aborted-reader', 'OwnedListener', "committed' = <<Len(attempts)>>", "committed' = <<1>>"),
  fault('ownership-keep-provisional', 'OwnedListener', "active' = committed'", "active' = active"),
  {...fault('ownership-keep-client-after-unmount', 'OwnedListener', "committed' = <<>> /\\ active' = <<>>", "committed' = <<>> /\\ active' = active"),
    config: 'HydrationOwnership.alt.cfg'},
];
