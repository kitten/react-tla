const panel = { file: 'FlightPanelCaller.tla', property: 'Panel' };
const mapping = { file: 'FlightTransportRefinement.tla', property: 'TransportRefinement' };

export default [
  { ...panel, name: 'panel-routes-left-handle-to-right',
    find: 'T!Initial(Input)', replace: 'T!Initial([Input EXCEPT ![1] = Right])' },
  { ...panel, name: 'panel-replays-without-saving-first', config: 'FlightPanelCaller.alt.cfg',
    find: 'THEN T!Tree(response) ELSE first', replace: 'THEN first ELSE first' },
  { ...mapping, name: 'transport-treats-publication-as-receipt',
    find: 'received |-> Ids(s.send.arrival)', replace: 'received |-> Server!Sent(s.server)' },
  { ...mapping, name: 'transport-forgets-demand-at-eof', config: 'FlightTransportRefinement.alt.cfg',
    find: '1 \\in s.send.clients[i].reads', replace: '1 \\in s.send.clients[i].reads /\\ ~s.send.ended' },
];
