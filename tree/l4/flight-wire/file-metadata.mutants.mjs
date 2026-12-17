const file = 'FlightFileMetadata.tla';
const recipe = {file: 'FlightFreshFileMetadata.tla', module: file};
export default [
  {name: 'authored-name-kept', ...recipe, property: 'ReceiverName',
    find: '<<"blob", timestamp>>', replace: '<<"authored.txt", timestamp>>'},
  {name: 'clock-reused', file, property: 'ReceiverClock',
    find: 'outcome = Receive(word, Clocks[demand])', replace: 'outcome = Receive(word, EarlyClock)'},
  {name: 'bytes-dropped', ...recipe, property: 'PayloadKept',
    find: 'Flatten(input[3])', replace: 'Head(input[3])'},
  {name: 'authored-fields-dropped', file, config: 'FlightFileMetadata.alt.cfg', property: 'AuthoredRetained',
    find: 'authored = Authored(profile)\n  /\\ word = Encode(authored)',
    replace: 'authored = Content(Authored(profile))\n  /\\ word = Encode(authored)'},
];
