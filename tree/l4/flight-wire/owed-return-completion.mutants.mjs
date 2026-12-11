// LLP 0155 B18. The mixed-route mutant is a negated reachability check.
export default ['Return', 'Record', 'Text'].flatMap(family => {
  const model = 'FlightSurplus' + family + 'Owed';
  const module = model + '.tla';
  const config = model + '.alt.cfg';
  const wf = family === 'Return' ? 'OW' : 'PW';
  const label = family.toLowerCase();
  return [
    { name: 'owed-' + label + '-mixed', file: module, module, config,
      find: 'MixedWitness == FALSE', replace: 'MixedWitness == TRUE', property: 'ExcludeMixedCompletion' },
    { name: 'owed-' + label + '-no-read', module, config,
      file: family === 'Return' ? module : 'FlightSurplus' + family + 'Split.tla',
      find: ' /\\ ' + wf + '(CLift(Read))', replace: '', property: 'CompletedProgram' },
    { name: 'owed-' + label + '-surplus-read', file: 'FlightSurplusClient.tla', module, config,
      find: '[cel EXCEPT !.st = "init", !.rd = RdOf(cel.row), !.obj = qobjs + 1]',
      replace: '[cel EXCEPT !.st = "init", !.rd = IF cel.row.k = "undef" THEN {3} ELSE RdOf(cel.row), !.obj = qobjs + 1]',
      property: 'ReturnOwnership' },
  ];
});
