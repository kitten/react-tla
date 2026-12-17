const file = 'FlightFileMetadata.tla';
export default [
  {name: 'authored-name-kept', file, property: 'ReceiverName',
    find: 'NameImpl == "blob"',
    replace: 'NameImpl == "authored.txt"'},
  {name: 'authored-clock-kept', file, property: 'ReceiverClock',
    find: 'ClockImpl == "generated"',
    replace: 'ClockImpl == "t123"'},
  {name: 'bytes-dropped', file, property: 'PayloadKept',
    find: 'BytesImpl == TRUE',
    replace: 'BytesImpl == FALSE'},
  {name: 'authored-fields-dropped', file, config: 'FlightFileMetadata.alt.cfg', property: 'AuthoredRetained',
    find: 'RetainImpl == TRUE',
    replace: 'RetainImpl == FALSE'},
];
