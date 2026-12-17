const constructors = 'ElementInputs.tla';
const slots = 'OptimisticSlots.tla';
export default [
  ['PropDescriptor.tla', 'freeze-in-production', 'CopyShape', '~dev /\\ (~same \\/ x.configurable)', 'FALSE'],
  ['PropDescriptor.tla', 'read-twice', 'ReadOnce', 'x.accessor THEN 1 ELSE 0', 'x.accessor THEN 2 ELSE 0'],
  [constructors, 'default-overwrites-null', 'DefaultChoice',
    'content == IF k = "null"', 'content == IF k = "null" /\\ ~Classic'],
  [constructors, 'copy-symbol', 'DescriptorCopy', '1, reuse, reuse,', '1, reuse, TRUE,'],
  [constructors, 'drop-empty-key', 'SpecialKeys', 'k = "empty" -> ""', 'k = "empty" -> "none"'],
  [constructors, 'always-honor-spread', 'OptimisticInput', 'IF Classic \\/ dev THEN "optimistic"', 'IF TRUE THEN "optimistic"'],
  [slots, 'keep-temporary-singleton', 'SingleReplacement', 'pin /\\ step = 1 THEN ids', 'pin THEN ids'],
  [slots, 'replace-temporary-sibling', 'ArrayReplacement', 'word = "pair" /\\ pin -> ids', 'word = "pair" /\\ pin -> <<3,2>>'],
  [slots, 'slot-before-exact', 'ExactMatch', 'word = "swap" -> <<2,3>>', 'word = "swap" -> <<1,3>>'],
].map(([file, name, property, find, replace]) => ({file, name, property, find, replace}));
