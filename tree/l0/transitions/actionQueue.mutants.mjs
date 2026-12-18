const file = '../../../public/environments/ActionQueueEnvironment.tla';
const change = (name, property, find, replace, config = 'ActionQueueCheck.cfg') =>
  ({name, file, config, property, find, replace});

export default [
  change('accept another callback after an Action rejection', 'CompleteCohort',
    'T!ActionFailure(TRUE, rest # <<>>, FALSE)', 'TRUE'),
  change('drop the inherited predecessor between Action callbacks', 'CompleteCohort',
    'Accept(Tail(waiting), FALSE, e.result, rest)', 'Accept(Tail(waiting), FALSE, InitialValue, rest)'),
  change('let a third Action start ahead of its predecessor', 'CompleteCohort',
    'T!ActionStart(waiting, active, result, e.id, e.previous)',
    'T!ActionStart(waiting, active, result, IF e.id = 3 THEN 2 ELSE e.id, e.previous)',
    'ActionQueueCheck.alt.cfg'),
  change('accept an unfinished Action suffix', 'CompleteCohort',
    'IF events = <<>> THEN FALSE', 'IF events = <<>> THEN TRUE'),
  change('omit the explicit adjustment from the call receipt', 'SelectedCalls',
    'Q!Effects(selected) \\o adjustments', 'Q!Effects(selected)'),
  change('treat a replayed call as a fresh class choice', 'SelectedCalls',
    'e.id \\in acknowledged \\/ e.classes', 'e.classes'),
  change('forget the call order in optimistic rebase', 'SelectedCalls',
    'Fresh(changes) /\\ T!Optimistic', 'T!Optimistic'),
  change('trust the returned value beside a valid receipt', 'SelectedCalls',
    'calls = effective /\\ shown = Q!Result(effective)', 'calls = effective'),
];
