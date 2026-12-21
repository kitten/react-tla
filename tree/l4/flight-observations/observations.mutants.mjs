const taint = 'FlightTaint.tla';
const debug = 'FlightDiagnosticAdapters.tla';
export default [
  {file: taint, name: 'taint-equal-copy', property: 'ObjectIdentity',
    find: "equalCopy' = Ok", replace: "equalCopy' = object"},
  {file: taint, name: 'forget-pending-holder', property: 'ValueLifetime',
    find: 'owners - 1 + 1', replace: 'owners - 1'},
  {file: taint, name: 'pay-unwritten-binary', property: 'BinaryEnd',
    find: 'paid == IF blocked THEN 1 ELSE 2', replace: 'paid == 2'},
  {file: debug, name: 'skip-second-debug-delivery', property: 'DebugAdapter',
    find: 'step < 4 /\\ step', replace: 'step < 3 /\\ step'},
  {file: debug, name: 'omit-debug-browser', property: 'DebugAdapter',
    find: 'b \\in BOOLEAN', replace: 'b = FALSE'},
  {file: debug, name: 'replay-disabled-log', property: 'ConsoleDelivery',
    find: 'replay == step >= 2', replace: 'replay == TRUE'},
  {file: debug, name: 'repeat-eval-warning', property: 'DebugAdapter',
    find: 'restricted /\\ ~checked', replace: 'restricted'},
  {file: debug, name: 'wrong-browser-badge', property: 'ConsoleDelivery',
    find: 'IF browser THEN "css" ELSE "ansi") ELSE', replace: '"ansi") ELSE'},
  {file: debug, name: 'ignore-side', property: 'DebugAdapter',
    find: 'IF main /\\ dev THEN', replace: 'IF FALSE THEN'},
];
