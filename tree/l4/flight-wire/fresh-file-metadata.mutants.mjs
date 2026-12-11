export default [
  ['retain-authored-fields', 'ProducerOmission',
    '![3][3][2] = recipe', '![3][3][2] = recipe \\o SubSeq(file, 4, 5)'],
  ['wrong-generated-name', 'ReceiverGeneration',
    'WithMetadata(file, <<"blob", timestamp>>)', 'WithMetadata(file, <<"other", timestamp>>)'],
  ['drop-file-part', 'OrderedContent',
    'Flatten(input[3])', 'input[3][1]'],
  ['reuse-clock-sample', 'LiteralComparisons',
    'IF demand = "early" THEN "late" ELSE "early"', 'demand'],
].map(([name, property, find, replace]) => ({
  name: 'fresh-file-metadata-' + name,
  file: 'FlightFreshFileMetadata.tla',
  config: 'FlightFreshFileMetadata.cfg',
  find,
  replace,
  property,
}));
