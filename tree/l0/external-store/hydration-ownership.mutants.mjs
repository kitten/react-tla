const fault = (name, property, find, replace) => ({
  name, file: 'HydrationOwnership.tla', property, find, replace,
});
export default [
  fault('ownership-start-with-shell', 'MarkupAgreement', 'Start(scenario, phase)\n  /\\ shell = "" /\\ initial = ""', 'scenario \\in Cases /\\ phase \\in {"start","shell"}\n  /\\ shell = (IF phase = "start" THEN "" ELSE "one") /\\ initial = (IF phase = "start" THEN "" ELSE Live)'),
  fault('ownership-relabel-local-version', 'MarkupAgreement', '/\\ localVersion = 0\n  /\\ retained = FALSE', '/\\ localVersion = 1\n  /\\ retained = FALSE'),
  fault('ownership-wrong-live-label', 'MarkupAgreement', 'ELSE "three"\nFirstText', 'ELSE "two"\nFirstText'),
  fault('ownership-overwrite-hydration', 'MarkupAgreement', 'Append(commits, "later")', '<<"later">>'),
  fault('ownership-omit-transfer', 'MarkupAgreement', 'c \\in Cases /\\ p =', 'c \\in (Cases \\ {"transfer"}) /\\ p ='),
  fault('ownership-disable-unmount', 'MarkupAgreement', 'phase = "updated" /\\ phase', 'FALSE /\\ phase'),
  fault('ownership-skip-ready-observation', 'MarkupAgreement', "phase' = \"ready\"", "phase' = \"updated\""),
  fault('ownership-trust-local-counter', 'MarkupAgreement', "retained' = (shell = first)", "retained' = (serverVersion = localVersion)"),
  fault('ownership-skip-refresh', 'MarkupAgreement', 'Append(commits, initial)', 'commits'),
  fault('ownership-drop-recovery-report', 'MarkupAgreement', "recovered' = IF retained' THEN 0 ELSE 1", "recovered' = 0"),
  fault('ownership-duplicate-attempt', 'OwnedListener', "attempts' = <<1,2>>", "attempts' = <<1,1>>"),
  fault('ownership-wrong-provisional', 'OwnedListener', "provisional' = <<1>> /\\ active' = <<1>>", "provisional' = <<2>> /\\ active' = <<2>>"),
  fault('ownership-notify-first-attempt', 'OwnedListener', "notified' = committed", "notified' = <<1>>"),
  fault('ownership-commit-aborted-reader', 'OwnedListener', "committed' = <<Len(attempts)>>", "committed' = <<1>>"),
  fault('ownership-keep-provisional', 'OwnedListener', "active' = committed'", "active' = active"),
  {...fault('ownership-keep-client-after-unmount', 'OwnedListener', "committed' = <<>> /\\ active' = <<>>", "committed' = <<>> /\\ active' = active"),
    config: 'HydrationOwnership.alt.cfg'},
];
