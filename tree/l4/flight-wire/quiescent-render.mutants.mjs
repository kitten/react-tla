export default [
  { name: 'quiescent-render-unfair', file: 'FlightQuiescentRender.tla', config: 'FlightQuiescentRender.alt.cfg',
    find: ' /\\ \\A i \\in Sides: WF_vars(Render(i))', replace: '', property: 'OwedRender' },
];
