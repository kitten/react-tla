export default [
  { name: 'row-completion-drops-fairness', file: 'FlightRowCompletion.tla', config: 'FlightRowCompletion.alt.cfg',
    find: ' /\\ WF_vars(Next)', replace: '', property: 'Completes' },
];
