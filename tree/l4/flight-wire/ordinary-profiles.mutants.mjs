const file = 'FlightOrdinaryProfiles.tla';
export default [
  {
    name: 'ordinary-profiles-unpaid-symbol', file, property: 'Accounting',
    find: "debt' = debt + Len(keys)", replace: "debt' = debt",
  },
  {
    name: 'ordinary-profiles-epoch-is-identity', file, property: 'Observation',
    find: 'DateValue(t[2], r.id, j)', replace: 'DateValue(t[2], t[2], 0)',
  },
  {
    name: 'ordinary-profiles-swap-registry-key', file, property: 'Observation',
    find: 'S(Recipe(t[2]).key)', replace: 'S(3 - Recipe(t[2]).key)',
  },
  {
    name: 'ordinary-profiles-drop-sentinel', file, property: 'Observation',
    find: '[] OTHER -> t\nPublish(site)', replace: '[] OTHER -> IF t = Sentinel THEN T("null", 0) ELSE t\nPublish(site)',
  },
  {
    name: 'ordinary-profiles-no-fair-progress', file, property: 'Completes',
    find: ' /\\ WF_vars(Next)', replace: '',
  },
];
