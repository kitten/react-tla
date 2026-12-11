const file = 'FlightObjectStreamModels.tla';

export default [
  ['publish-blob-before-head', 'Delivery',
    '"head" \\in SetOf(word)', '"root" \\in SetOf(word)'],
  ['dispatch-partial-row', 'Ready',
    "IF cursor' % 2 = 0 THEN Dispatch(word[cursor' \\div 2])",
    "IF cursor' % 2 = 1 THEN Dispatch(word[(cursor'+1) \\div 2])"],
  ['bypass-waiting-head', 'Ordered',
    'IF listeners = <<>>', 'IF listeners = <<>> \\/ row = "first"'],
  ['reverse-wake', 'Ordered',
    "effects' = effects \\o Flatten(listeners)",
    "effects' = effects \\o Flatten([i \\in 1..Len(listeners) |-> listeners[Len(listeners)+1-i]])"],
  ['drop-terminal-read-service', 'Completes',
    '/\\ pending /\\ Len(reads) < Len(effects)',
    '/\\ pending /\\ Len(reads) < Len(effects) /\\ Len(reads) < Len(Offers)-1'],
].map(([label, property, find, replace]) => ({
  name: 'object-stream-models-' + label, file, property, find, replace,
}));
