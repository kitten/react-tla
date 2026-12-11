export default [
  ['early-close', 'OrderedWord', 'Append(word, Frames[i])', 'Append(word, IF i = 4 THEN Frames[5] ELSE Frames[i])'],
  ['drop-partial', 'OrderedBytes', 'Append(queue, SubSeq(payload, offset + 1, last))',
    'IF last < Len(payload) THEN queue ELSE Append(queue, SubSeq(payload, offset + 1, last))'],
  ['preserve-enqueue', 'ReadShape', 'ELSE Min(owed, Len(Flatten(queue)))\n\nService',
    'ELSE Min(owed, Len(Head(queue)))\n\nService', 'FlightNativeByteProducer.alt.cfg'],
  ['lose-terminal-debt', 'Complete', '  /\\ Ready\n  /\\ IF queue', '  /\\ Ready /\\ queue # <<>>\n  /\\ IF queue'],
].map(([label, property, find, replace, config]) => ({
  name: 'native-byte-producer-' + label, file: 'FlightNativeByteProducer.tla', property, find, replace, config,
}));
