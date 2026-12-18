const fault = (name, property, find, replace, wider = false) => ({
  name, property, find, replace, file: 'ProjectionKernel.tla',
  config: wider ? 'ProjectionKernel.alt.cfg' : 'ProjectionKernel.cfg',
});

export default [
  fault('consume another private input', 'PrivateFrame',
    '[cursor EXCEPT ![i] = 1 - @]', '[j \\in Ports |-> 1 - cursor[j]]'),
  fault('permit a turn on a frozen owner', 'PrivateFrame',
    "intent[i] = 0\n  /\\ cell'", "TRUE\n  /\\ cell'"),
  fault('reserve a different reader sample', 'SealedInput',
    'i \\in writers \\/ v = cell[i]', 'TRUE'),
  fault('expose a prefix of the publication', 'AtomicDelivery',
    'IF i \\in members THEN 1 - cursor[i]', 'IF i \\in members /\\ i # Width THEN 1 - cursor[i]', true),
  fault('retain the prior value of a writer', 'AtomicDelivery',
    'IF i \\in writers THEN intent[i] ELSE cell[i]', 'cell[i]'),
  fault('publish while one owner is missing', 'AtomicDelivery',
    '  /\\ Ready\n', '  /\\ members # {}\n'),
  fault('attach an old receipt', 'CohortTicket',
    'IF i \\in members THEN 1 ELSE 0', 'IF i \\in members THEN 2 ELSE 0'),
  fault('give the third observer a different ticket', 'CohortTicket',
    'IF i \\in members THEN 1 ELSE 0', 'IF i \\in members THEN (IF i = 3 THEN 2 ELSE 1) ELSE 0', true),
  fault('withhold continuous publication service', 'PublicationService',
    'WF_vars(Publish)', 'TRUE'),
];
