const file = 'FlightNativeConstructors.tla';
const config = 'FlightNativeConstructors.alt.cfg';

export default [
  ['early-close', 'ReadDelivery',
    '/\\ \\A r \\in Readers: Has(word, Holder(r, Len(Inputs(r))))\n  /\\ closed\'',
    '/\\ word # Empty\n  /\\ closed\''],
  ['file-part-order', 'Payload', 'Seen[pos[i]][4]', 'Seen[pos[Len(inputs) + 1 - i]][4]'],
  ['duplicate-entry-order', 'Payload', 'ELSE recipe[i]]', 'ELSE IF i = 1 THEN recipe[4] ELSE recipe[i]]'],
  ['merge-equal', 'Identity', '<<r, value>>', '<<IF r = 2 THEN 1 ELSE r, value>>'],
  ['lose-retained-demand', 'Complete',
    'demanded /\\ observed = Empty /\\ Has(Seen, Root)',
    'demanded /\\ ~eof /\\ observed = Empty /\\ Has(Seen, Root)'],
].map(([label, property, find, replace]) => ({
  name: 'native-constructors-' + label, file, config, property, find, replace,
}));
