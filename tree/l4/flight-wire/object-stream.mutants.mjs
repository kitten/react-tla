const file = 'FlightObjectStream.tla';

export default [
  ['publish-blob-before-head', 'Delivery',
    '~Control /\\ "head" \\in SetOf(word) /\\ "blob" \\notin SetOf(word)',
    '~Control /\\ "root" \\in SetOf(word) /\\ "blob" \\notin SetOf(word)'],
  ['dispatch-partial-row', 'Ready',
    "IF cursor' % 2 = 0 THEN Dispatch(word[cursor' \\div 2])",
    "IF cursor' % 2 = 1 THEN Dispatch(word[(cursor'+1) \\div 2])"],
  ['bypass-waiting-head', 'Ordered',
    'IF owed = <<>>', 'IF owed = <<>> \\/ row # "C"'],
  ['skip-close', 'Ordered',
    "effects' = effects \\o owed", "effects' = effects \\o SubSeq(owed, 1, IF \"C\" \\in Seen THEN Len(owed)-1 ELSE Len(owed))"],
  ['drop-terminal-read-service', 'Completes',
    '/\\ pending /\\ Len(reads) < Len(effects)',
    '/\\ pending /\\ Len(reads) < Len(effects) /\\ Len(reads) < Items'],
].map(([label, property, find, replace]) => ({
  name: 'object-stream-' + label, file, property, find, replace,
}));
