const file = 'FlightTransportConcrete.tla';
export default [
  {name: 'three-read-counted-complete', file, property: 'UnpaidThree',
    find: 'ImplShort(program, cut) == Len(Results(cut)) # program',
    replace: 'ImplShort(program, cut) == FALSE'},
  {name: 'answers-collapsed', file, property: 'AnswerSplit',
    find: 'ImplAnswer(a, b) == a.answer = b.answer',
    replace: 'ImplAnswer(a, b) == a.answer = b.answer \\/ {a.answer, b.answer} = {"error", "interruption"}'},
  {name: 'prefix-dropped', file, property: 'PrefixSplit',
    find: 'ImplUnits(a, b) == a.units = b.units',
    replace: 'ImplUnits(a, b) == TRUE'},
  {name: 'terminal-ignored', file, property: 'TerminalSplit',
    find: 'ImplAnswer(a, b) == a.answer = b.answer',
    replace: 'ImplAnswer(a, b) == TRUE'},
  {name: 'short-program-owes', file, config: 'FlightTransportConcrete.alt.cfg', property: 'ShortAgrees',
    find: 'ImplShort(program, cut) == Len(Results(cut)) # program',
    replace: 'ImplShort(program, cut) == TRUE'},
];
