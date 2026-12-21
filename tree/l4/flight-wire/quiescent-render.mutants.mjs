export default [
  { name: 'quiescent-render-projects-allocation-token', file: 'FlightQuiescentRender.tla',
    find: 'Allowed(d) == <<d.label, d.slots>>',
    replace: 'Allowed(d) == <<d.token, d.slots>>', property: 'Observations' },
  { name: 'quiescent-render-unfair', file: 'FlightQuiescentRender.tla', config: 'FlightQuiescentRender.alt.cfg',
    find: ' /\\ \\A i \\in Sides: WF_vars(Render(i))', replace: '', property: 'OwedRender' },
  { name: 'quiescent-render-shares-allocation', file: 'FlightQuiescentRender.tla',
    find: 'token |-> i', replace: 'token |-> 1', property: 'Observations' },
  { name: 'quiescent-render-shares-diagnostic', file: 'FlightQuiescentRender.tla',
    find: 'diagnostic |-> i', replace: 'diagnostic |-> 1', property: 'Observations' },
  { name: 'quiescent-render-forgets-both-labels', file: 'FlightQuiescentRender.tla',
    find: '<<d.label, d.slots>>', replace: '<<0, d.slots>>', property: 'Observations' },
];
