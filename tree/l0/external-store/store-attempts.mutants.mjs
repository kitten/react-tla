const fault = (name, property, find, replace) => ({
  name, file: 'StoreAttempts.tla', property, find, replace,
});
export default [
  fault('attempt-forged-getter', 'RegisteredRead', 'returned |-> v', 'returned |-> "v1"'),
  fault('attempt-stale-review', 'RegisteredRead', "retry' = (version # sample.returned)", "retry' = FALSE"),
  fault('attempt-split-selector', 'AttemptPublication', 'retry \\/ path \\in {"discard", "between"}', 'retry \\/ path = "discard"'),
  fault('attempt-lost-refresh', 'AttemptPublication', 'THEN <<"refresh">>', 'THEN <<>>'),
  fault('attempt-lost-notification', 'AttemptPublication', 'THEN <<"notify">>', 'THEN <<>>'),
  fault('attempt-cross-reader-text', 'AttemptPublication', "output' = next.selected", "output' = next.selected + 2"),
  fault('attempt-retain-abandoned-registration', 'RegistrationBalance', "active' = IF abandon THEN <<>> ELSE active", "active' = active"),
  fault('attempt-duplicate-listener', 'RegistrationBalance', "active' = <<next.attempt>>", "active' = <<next.attempt, next.attempt>>"),
  {...fault('attempt-retain-unmounted-listener', 'RegistrationBalance', "live' = <<>> /\\ active' = <<>>", "live' = <<>> /\\ active' = active"),
    config: 'StoreAttempts.alt.cfg'},
];
