export default [
  {file: 'NativeSequence.tla', name: 'close-before-item-blob', property: 'StreamEffects',
    find: 'IF k < 4 THEN', replace: 'IF k < 3 THEN'},
  {file: 'NativeSequence.tla', name: 'finish-return-on-c', property: 'IndexedResults',
    find: 'THEN k >= 5 ELSE', replace: 'THEN k >= 3 ELSE'},
  {file: 'NativeSequence.tla', name: 'hold-extra-for-return', property: 'IndexedResults',
    find: 'IF k >= 3 THEN "done"', replace: 'IF k >= 5 THEN "done"'},
  {file: 'NativeTransfer.tla', name: 'publish-across-hole', property: 'NativePrefix',
    find: 'CanPublish(s,2)', replace: '(CanPublish(s,2) \\/ (iterator /\\ i = 1 /\\ 2 \\in s.ready))'},
  {file: 'NativeTransfer.tla', name: 'lose-terminal-owner', property: 'NativePrefix',
    find: 'Record(s, i,', replace: 'Record(s, IF i = 3 THEN 2 ELSE i,'},
  {file: 'NativeTransfer.tla', name: 'stall-late-demand', property: 'NativeDrain',
    find: '/\\ Advance', replace: '/\\ Advance /\\ ~(step = 6 /\\ late)'},
];
