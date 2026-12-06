const file = 'FlightCapturePressure.tla';
const alt = 'FlightCapturePressure.alt.cfg';
export default [
  { name: 'capture-pressure-ledger-breaks', file,
    find: 'ELSE IF Fault = "bypass" THEN "regular" ELSE "return"', replace: 'ELSE "regular"',
    property: 'LedgerFirst' },
  { name: 'capture-pressure-last-result', file, config: alt,
    find: 'keep == IF Fault = "nonsticky"', replace: 'keep == IF TRUE', property: 'StopAfterFalse' },
  { name: 'capture-pressure-keeps-debt', file,
    find: "ELSE /\\ pending' = pending - 1", replace: "ELSE /\\ pending' = pending", property: 'DebtExact' },
  { name: 'capture-pressure-keeps-handed', file, config: alt,
    find: 'IF ~keep /\\ Fault = "keephanded"', replace: 'IF ~keep', property: 'NoDuplicateOrLoss' },
  { name: 'capture-pressure-closes-early', file,
    find: 'IF pending = 0 /\\ dest', replace: 'IF dest', property: 'CloseComplete' },
  { name: 'capture-pressure-closes-on-failed-test', file,
    find: 'ELSE UNCHANGED <<closed, dest, seen>>',
    replace: "ELSE /\\ closed' = TRUE /\\ UNCHANGED <<dest, seen>>", property: 'NoPostClose' },
  { name: 'capture-pressure-no-drain', file, config: alt,
    find: '/\\ Fault # "nodrain"', replace: '/\\ FALSE', property: 'EventualClose' },
];
