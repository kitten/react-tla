// Reuse the owed-return controls at the distinct text-yield/ID-2 bounds.
import owed from './owed-return-completion.mutants.mjs';

export default [['Scalar', 'Return'], ['Record', 'Record'], ['Text', 'Text']].flatMap(([label, family]) => {
  const module = 'FlightTextYield' + label + 'Bound.tla';
  const config = module.replace('.tla', '.cfg');
  const fair = module.replace('.tla', '.alt.cfg');
  const base = 'FlightSurplus' + family + 'Owed.tla';
  const name = 'text-yield-' + label.toLowerCase() + '-';
  const controls = owed.filter(m => m.module === base).map(m => ({
    ...m, module, config: m.property === 'CompletedProgram' ? fair : config,
    property: { CompletedProgram: 'BoundedCompletion', ReturnOwnership: 'BoundedOwnership',
      ExcludeMixedCompletion: 'ExcludeMixedRoute' }[m.property],
    name: name + m.name.replace(/^owed-[^-]+-/, ''),
    replace: m.replace.replace('THEN {3}', 'THEN {2}'),
  }));
  return [
    ...controls,
    { name: name + 'terminal-no-writer', file: 'FlightSurplusClient.tla', module, config,
      find: 'ELSE r.refs \\cup qwrefs', replace: 'ELSE qwrefs', property: 'TextYieldReturnSeam' },
    { name: name + 'reserved-late', file: base, module, config,
      find: 'OWitness == "off"', replace: 'OWitness == "late"', property: 'ExcludeReservedRoute' },
    { name: name + 'no-terminal-then', file: base, module, config: fair,
      find: 'OThens == \\A k \\in NeedThens :',
      replace: 'OThens == \\A k \\in NeedThens \\ {NItems + 1} :', property: 'BoundedCompletion' },
  ];
});
