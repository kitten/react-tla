const file = 'FlightOrderedCompletion.tla';
export default [
  { name: 'ordered-completion-drops-blob-input', file,
    find: '{"start", "inlineBytes", "blobInput"}', replace: '{"start", "inlineBytes"}', property: 'Writers' },
  { name: 'ordered-completion-drops-return-input', file,
    find: 'r = "returnBody" -> {"returnInput"}', replace: 'r = "returnBody" -> {}', property: 'Writers' },
  { name: 'ordered-completion-blocks-direct-writer', file, config: 'FlightOrderedCompletion.alt.cfg',
    find: 'Iterator)) -> {"start"}', replace: 'Iterator)) -> {"start", "itemBody"}', property: 'Writers' },
  { name: 'ordered-completion-drops-fairness', file: 'FlightOrderedCompletion.tla',
    config: 'FlightOrderedCompletion.alt.cfg', find: ' /\\ WF_all(Next)', replace: '', property: 'Drains' },
];
