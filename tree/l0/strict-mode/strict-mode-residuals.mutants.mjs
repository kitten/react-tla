const file = 'StrictModeResiduals.tla';
export default [
  {name: 'replay-readers-skipped', file, property: 'TwoReaders',
    find: 'value == IF replay THEN 7 ELSE 1', replace: 'value == 1'},
  {name: 'both-readers-disconnected', file, property: 'TwoReaders',
    find: 'active == IF reconnect THEN 1 ELSE 0', replace: 'active == 0'},
  {name: 'held-copies-store', file, property: 'UpdateResubscribe',
    find: 'held |-> 1', replace: 'held |-> written'},
  {name: 'update-stays-subscribed', file, property: 'UpdateResubscribe',
    find: 'Gap(1)', replace: '<< <<"write", 2>> >>'},
  {name: 'render-double-collapsed', file, property: 'RenderInterleave',
    find: 'values |-> IF m = "dev" THEN <<1, 3, 3>> ELSE <<1, 3>>', replace: 'values |-> <<1, 3>>'},
  {name: 'production-layout-render-lost', file, config: 'StrictModeResiduals.alt.cfg', property: 'LayoutInterleave',
    find: 'LET n == 2 * Bodies(m)', replace: 'LET n == IF m = "prod" THEN 1 ELSE 4'},
];
