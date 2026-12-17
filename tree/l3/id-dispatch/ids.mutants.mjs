const file = 'IdDispatch.tla';
export default [
  {file, name: 'reallocate-during-rerender', property: 'FiberAllocation',
    find: 'step \\in {0, 3}', replace: 'step \\in {0, 1, 3}'},
  {file, name: 'allow-outside-render', property: 'FiberAllocation',
    find: 'step = 4 THEN <<"invalid">>', replace: 'step = 4 THEN ids'},
  {file, name: 'share-flight-counter', property: 'FlightAllocation',
    find: "allocated' = Len(ids')", replace: "allocated' = allocated + Len(ids')"},
  {file, name: 'ignore-second-prefix', property: 'FlightAllocation',
    find: 'step < 2 THEN RequestOne', replace: 'step < 3 THEN RequestOne'},
  {file, name: 'inspect-unmounted-pair', property: 'InspectAllocation',
    find: 'ELSE SubSeq(Client, 3, 4)', replace: 'ELSE SubSeq(Client, 1, 2)'},
];
