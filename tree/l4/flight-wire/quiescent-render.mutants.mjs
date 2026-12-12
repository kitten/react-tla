export default [
  { name: 'quiescent-render-projects-allocation-token', file: 'FlightQuiescentRender.tla',
    find: 'Allowed(d) == <<d.label, d.slots>>',
    replace: 'Allowed(d) == <<d.token, d.slots>>', property: 'Observations' },
  { name: 'quiescent-render-unfair', file: 'FlightQuiescentRender.tla', config: 'FlightQuiescentRender.alt.cfg',
    find: ' /\\ \\A i \\in Sides: WF_vars(Render(i))', replace: '', property: 'OwedRender' },
];
