const file = 'DOMForms.tla';
export default [
  {file, name: 'retain-edited-form', property: 'FormReset',
    find: "value' = \"3\"", replace: "value' = value"},
  {file, name: 'publish-default-amount', property: 'FormStatus',
    find: "amount' = value", replace: "amount' = \"3\""},
  {file, name: 'reset-passive-host', property: 'HostTransition',
    find: "resets' = calls", replace: "resets' = 1"},
  {file, name: 'swallow-null-idle-error', property: 'HostTransition',
    find: "errors' = IF scenario = \"nullIdle\" THEN 1 ELSE 0", replace: "errors' = 0"},
];
