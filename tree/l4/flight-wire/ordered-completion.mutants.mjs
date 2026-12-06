export default [
  { name: 'ordered-completion-drops-fairness', file: 'FlightOrderedCompletion.tla',
    config: 'FlightOrderedCompletion.alt.cfg', find: ' /\\ WF_all(Next)', replace: '', property: 'Drains' },
];
