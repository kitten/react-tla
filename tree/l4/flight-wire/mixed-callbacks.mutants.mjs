const file = 'FlightMixedCallbacks.tla';
const edit = (name, find, replace, property, config) => ({
  name: 'mixed-callbacks-' + name, file, find, replace, property, ...(config && { config }),
});

export default [
  edit('definition-wakes', "pos'[1] = YieldRow", "pos'[1] = 1", 'Delivery'),
  edit('sibling-wakes', 'h = 1 /\\ pos\'[1] = YieldRow',
    "(h = 1 /\\ pos'[1] = YieldRow) \\/ (h = 2 /\\ pos'[h] = Len(Words[h]))", 'Delivery'),
  edit('reverse-list', 'Burst(1) \\o Burst(2) \\o Burst(3)',
    'Burst(3) \\o Burst(2) \\o Burst(1)', 'Delivery'),
  edit('defer-nested', '<<Event(1), Event(0), Event(4)>>',
    '<<Event(1), Event(4), Event(0)>>', 'Delivery'),
  edit('wrong-payload', 'Key(Site(id)), Payload', 'Key(Site(id)), "wrong"', 'Delivery'),
  edit('detach-second-reader', 'IF id = 2 THEN SecondSite ELSE 1',
    'IF id = 2 /\\ Repeatable THEN SecondSite+1 ELSE 1', 'Delivery'),
  edit('retain-fast', 'IF Closed(h) /\\ k > frozen[h] THEN 0 ELSE k',
    'k', 'Selection'),
  edit('collapse-fast', 'THEN <<0, j>> ELSE', 'THEN <<0, 0>> ELSE', 'Selection'),
  edit('unserved-attachment', '/\\ WF_vars(Attach)', '', 'Completed', 'FlightMixedCallbacks.alt.cfg'),
  ...['pending', 'late', 'split', 'sibling-close', 'reserved', 'fast', 'shared-surplus'].map(route =>
    edit('reach-' + route, 'Witness == "off"', 'Witness == "' + route + '"', 'WitnessExcluded')),
];
