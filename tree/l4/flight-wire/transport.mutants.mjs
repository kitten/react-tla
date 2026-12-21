const panel = { file: 'FlightPanelCaller.tla', property: 'Panel' };
const mapping = { file: 'FlightTransportRefinement.tla', property: 'TransportRefinement' };

export default [
  ...['', '.alt'].flatMap(suffix => [
    ...[
      ['public', '../../../public/contracts/FlightTransportContract.tla'],
      ['wire', 'FlightWireContract.tla'],
    ].map(([side, file]) => ({
      ...mapping, file, name: 'transport-' + side + '-extra-publication' + suffix,
      config: 'FlightTransportRefinement' + suffix + '.cfg',
      find: 't = Apply(s,e)',
      replace: '(t = Apply(s,e) \\/ (e = Publish(0) /\\ Enabled(s,Publish(1)) /\\ t = Apply(s,Publish(1))))',
    })),
    { ...panel, name: 'panel-postpones-root-to-end' + suffix,
      config: 'FlightPanelCaller' + suffix + '.cfg',
      find: 'Next == \\E e \\in T!Alphabet :',
      replace: 'Next == \\E e \\in T!Alphabet :\n          /\\ (e # T!ReadRoot \\/ response.closed)' },
    { ...mapping, name: 'transport-driver-omits-replay' + suffix, file: 'FlightWireContract.tla',
      config: 'FlightTransportRefinement' + suffix + '.cfg',
      find: 'e \\in Alphabet : Offer', replace: 'e \\in Alphabet \\ {Again} : Offer' },
    { name: 'wire-driver-postpones-root-to-end' + suffix, file: 'FlightWireContract.tla',
      config: 'FlightWireContract' + suffix + '.cfg', property: 'Progress',
      find: 'e \\in Alphabet : Offer',
      replace: 'e \\in Alphabet : (e # ReadRoot \\/ wire.send.ended) /\\ Offer' },
    { name: 'wire-driver-omits-replay' + suffix, file: 'FlightWireContract.tla',
      config: 'FlightWireContract' + suffix + '.cfg', property: 'Progress',
      find: 'e \\in Alphabet : Offer', replace: 'e \\in Alphabet \\ {Again} : Offer' },
  ]),
  { name: 'wire-caller-postpones-root-to-end', file: 'FlightWireCaller.tla', property: 'Caller',
    find: 'e \\in W!Alphabet : W!Offer',
    replace: 'e \\in W!Alphabet : (e # W!ReadRoot \\/ response.send.ended) /\\ W!Offer' },
  { ...panel, name: 'panel-routes-left-handle-to-right',
    find: 'T!Initial(Input)', replace: 'T!Initial([Input EXCEPT ![1] = Right])' },
  { ...panel, name: 'panel-replays-without-saving-first', config: 'FlightPanelCaller.alt.cfg',
    find: 'THEN T!Tree(response) ELSE first', replace: 'THEN first ELSE first' },
  { ...mapping, name: 'transport-treats-publication-as-receipt',
    find: 'received |-> Ids(s.send.arrival)', replace: 'received |-> Server!Sent(s.server)' },
  { ...mapping, name: 'transport-forgets-demand-at-eof', config: 'FlightTransportRefinement.alt.cfg',
    find: '1 \\in s.send.clients[i].reads', replace: '1 \\in s.send.clients[i].reads /\\ ~s.send.ended' },
];
