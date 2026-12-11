const file = 'FlightMixedCallbackPair.tla';
const edit = (name, find, replace, property = 'PairDelivery', config) => ({
  name: 'mixed-callback-pair-' + name, file, find, replace, property, ...(config && { config }),
});

export default [
  edit('wrong-receiver', 'Key(Targets[i]), PairResult(i)', 'Key(Targets[1]), PairResult(i)'),
  edit('wrong-payload', 'Key(Targets[i]), PairResult(i)', 'Key(Targets[i]), PairResult(1)'),
  edit('wrong-owner-release', "IsReady(i, pos')", "IsReady(1, pos')"),
  edit('deduplicate-alias', String.raw`JobEntries(1) \o JobEntries(2)`, String.raw`JobEntries(1) \o (IF pair = "alias" THEN <<>> ELSE JobEntries(2))`),
  edit('reverse-alias-wake', String.raw`JobEntries(1) \o JobEntries(2)`, String.raw`JobEntries(2) \o JobEntries(1)`),
  edit('unserved-jobs', '/\\ WF_all(PairService)', '', 'PairCompleted', 'FlightMixedCallbackPair.alt.cfg'),
  ...['compete-pending', 'first-wins', 'second-wins', 'alias-wake', 'alias-late'].map(route =>
    edit('reach-' + route, 'PairWitness == "off"', 'PairWitness == "' + route + '"', 'PairWitnessExcluded')),
];
