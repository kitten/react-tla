const file = 'MemoRows.tla';
export default [
  {name: 'memo-default-ignores-ref', file, property: 'BailoutGate',
    find: 'oldRef = nextRef /\\ Shallow', replace: 'Shallow'},
  {name: 'memo-row-stale-callback', file, property: 'CommittedProps',
    find: "IF rendered' THEN incoming ELSE previous",
    replace: "IF rendered' THEN [incoming EXCEPT !.callback = previous.callback] ELSE previous"},
  {name: 'memo-row-stale-object', file, property: 'CommittedProps',
    find: "IF rendered' THEN incoming ELSE previous",
    replace: "IF rendered' /\\ \"object\" \\in DOMAIN previous /\\ \"object\" \\in DOMAIN incoming THEN [incoming EXCEPT !.object = previous.object] ELSE incoming"},
  {name: 'memo-default-forces-skip',
    file: '../../../public/contracts/MemoContract.tla', config: 'MemoRows.cfg', property: 'ExactOffers',
    find: '~rendered => CanBailOut', replace: '(~rendered) = CanBailOut'},
];
