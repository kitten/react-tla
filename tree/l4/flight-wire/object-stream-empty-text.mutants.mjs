const file = 'FlightObjectStreamEmptyText.tla';

export default [
  ['dispatch-at-header', 'Ordered',
    'IF row = "empty" THEN "" ELSE row', 'row'],
  ['duplicate-empty', 'Ordered',
    'THEN <<row>> ELSE <<>>', 'THEN (IF row = "empty" THEN <<row, row>> ELSE <<row>>) ELSE <<>>'],
  ['reverse-wake', 'Ordered',
    'IF row = "blob" THEN waiting', 'IF row = "blob" THEN [i \\in 1..Len(waiting) |-> waiting[Len(waiting)+1-i]]'],
  ['drop-terminal-read', 'Completes',
    'Len(reads) < Len(effects)', 'Len(reads) < Len(effects) /\\ Len(reads) < Len(Ordinals)-1'],
].map(([label, property, find, replace]) => ({
  name: 'object-stream-empty-text-' + label, file, property, find, replace,
}));
