const file = 'FlightTransportConcrete.tla';
const pair = {file: 'FlightTransportPair.tla', module: file};
export default [
  {name: 'serve-late-before-eof', file, property: 'Refinement',
    find: 'ReadBeforeEnd == Schedule # "late"', replace: 'ReadBeforeEnd == TRUE'},
  {name: 'three-read-counted-complete', ...pair, property: 'UnpaidThree',
    find: 'ELSE Len(StreamResults(cut)) = program', replace: 'ELSE TRUE'},
  {name: 'answers-collapsed', file, property: 'AnswerSplit',
    find: 'ReadBeforeEnd == Schedule # "late"', replace: 'ReadBeforeEnd == FALSE'},
  {name: 'prefix-dropped', ...pair, property: 'PrefixSplit',
    find: 'StreamResults(a) = StreamResults(b)', replace: 'a.answer = b.answer'},
  {name: 'terminal-ignored', ...pair, property: 'TerminalSplit',
    find: 'StreamResults(a) = StreamResults(b)', replace: 'a.units = b.units'},
  {name: 'short-program-owes', ...pair, property: 'ShortAgrees',
    find: 'ELSE Len(StreamResults(cut)) = program', replace: 'ELSE FALSE'},
  {name: 'loop-loses-difference', ...pair, config: 'FlightTransportConcrete.alt.cfg', property: 'LoopSplit',
    find: 'StreamResults(a) = StreamResults(b)', replace: 'a.answer = b.answer'},
];
