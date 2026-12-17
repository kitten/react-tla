const legacy = 'LegacyHTML.tla';
const stream = 'FizzPlatforms.tla';
const fb = 'PrivateFizz.tla';
const markup = 'Markup.tla';
export default [
  {file: legacy, name: 'static-marker', property: 'StaticOnly',
    find: 'plain THEN "none"', replace: 'plain THEN "completed"'},
  {file: legacy, name: 'string-no-diagnostic', property: 'StringFallback',
    find: 'dev /\\ ~plain', replace: 'FALSE /\\ ~plain'},
  {file: stream, name: 'no-shell-event', property: 'PipeableOptions',
    find: 'pipe THEN <<"shell","all">>', replace: 'pipe THEN <<"all">>'},
  {file: stream, name: 'no-module-hint', property: 'ReadableOptions',
    find: 'ELSE <<"preload","modulepreload",', replace: 'ELSE <<"preload",'},
  {file: stream, name: 'lose-postponed-token', property: 'WebResume',
    find: "retained' = resume", replace: "retained' = FALSE"},
  {file: stream, name: 'reuse-nonce', property: 'PipeResume',
    find: 'resume THEN "xyz"', replace: 'resume THEN "abc"'},
  {file: 'RequestStorage.tla', name: 'capture-all-stores', property: 'WakeContext',
    find: 'IF captures THEN resume', replace: 'IF TRUE THEN resume'},
  {file: fb, name: 'finish-before-pull', property: 'PullDrain',
    find: 'failed \\/ n >= 5', replace: 'failed \\/ n >= 4'},
  {file: fb, name: 'drop-abort-drain', property: 'AbortAfterShell',
    find: 'failed THEN "handoff"', replace: 'failed THEN ""'},
  {file: markup, name: 'allow-server-ref', property: 'HTMLOnly',
    find: 'flight THEN "server-ref"', replace: 'flight THEN "complete"'},
  {file: markup, name: 'swallow-throw', property: 'MarkupDelivery',
    find: 'OTHER -> "original"', replace: 'OTHER -> "complete"'},
];
