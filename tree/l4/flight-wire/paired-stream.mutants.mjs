const file = 'FlightPairedStream.tla';

const faults = [
  ['delay-byte', 'LocalService', '\\/ ReadByte', '\\/ (eof /\\ ReadByte)'],
  ['delay-object', 'LocalService', '\\/ ReadObject', '\\/ (eof /\\ ReadObject)'],
  ['delay-root', 'LocalService', '\\/ Expose', '\\/ (eof /\\ Expose)'],
  ['only-single-byte', 'LocalService', '\\E n \\in 1..Len(byteQueue):', '\\E n \\in {1}:'],
  ['split-root', 'FIFO', 'THEN Publish(Starts)', 'THEN Publish(<<"root">>)'],
  ['merge-handles', 'Handles', 'Bind("object", "2")', 'Bind("object", "1")'],
  ['swap-byte-window', 'BytePrefix', 'ELSE <<0, 255>>', 'ELSE <<255, 0>>'],
  ['skip-first-fragment', 'BytePrefix',
    "byteQueue' = Append(byteQueue, Bytes(r)[p-5])",
    "byteQueue' = IF p = 6 THEN byteQueue ELSE Append(byteQueue, Bytes(r)[p-5])"],
  ['drop-local-byte-close', 'BytePrefix',
    "byteClosed' = TRUE", "byteClosed' = byteClosed"],
  ['bypass-object-debt', 'ObjectPrefix',
    'IF owed = <<>>', 'IF owed = <<>> \\/ value = "ready text"'],
  ['gate-byte-drain-on-object', 'LocalService',
    '/\\ exposed /\\ ~byteDone', '/\\ exposed /\\ ~byteDone /\\ objectRead = ObjectWord'],
  ['gate-object-drain-on-byte', 'LocalService',
    '/\\ exposed /\\ Len(objectRead) < Len(effects)',
    '/\\ exposed /\\ byteDone /\\ Len(objectRead) < Len(effects)'],
  ['starve-eof-service', 'Completes',
    '/\\ ~eof /\\ sealed /\\ row = Len(word)',
    '/\\ ~eof /\\ sealed /\\ row < Len(word) /\\ row = Len(word)'],
  ['remove-fairness', 'Completes', ' /\\ WF_vars(Next)', ''],
];

const witnesses = [
  ['byte-done-with-object-unpublished',
    'byteDone /\\ "head" \\notin Published /\\ ~sealed'],
  ['object-done-with-byte-unpublished',
    'objectRead = ObjectWord /\\ "byte-1" \\notin Published /\\ ~sealed'],
  ['partial-byte-visible',
    'byteRead = <<58>> /\\ offset = 6 /\\ "byte-1" \\notin Seen'],
  ['both-closes-with-object-owed',
    'byteDone /\\ owed = ObjectWord /\\ "blob" \\notin Seen'],
  ['retained-after-eof', 'eof /\\ ~exposed /\\ effects = ObjectWord /\\ byteQueue = ByteWord'],
].map(([name, condition]) => [
  'witness-' + name, 'FIFO', 'FIFO ==\n', 'FIFO ==\n  /\\ ~(' + condition + ')\n',
]);

export default [...faults, ...witnesses].map(([name, property, find, replace]) => ({
  name: 'paired-stream-' + name, file, property, find, replace,
}));
