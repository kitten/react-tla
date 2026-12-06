const file = 'FlightIteratorService.tla';
export default [
  { name: 'iterator-service-hard-codes-return', file, config: 'FlightIteratorService.alt.cfg',
    find: 'Fault = "fixed return" /\\ i \\in Slots', replace: 'i \\in Slots', property: 'Settlements' },
  { name: 'iterator-service-grants-at-end', file,
    find: 'IF Fault = "end grants" THEN committed\' = Sites ELSE UNCHANGED committed',
    replace: 'committed\' = Sites', property: 'EndIsSilent' },
  { name: 'iterator-service-drops-fairness', file,
    find: ' /\\ WF_vars(Service)', replace: '', property: 'OwedService' },
];
