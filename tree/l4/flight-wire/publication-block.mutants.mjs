const block = 'FlightPublicationBlock.tla';
const flush = 'FlightIteratorHintsFlush.tla';
// The alternate cfg is the record yield block of LLP 0150: two pairs and
// the yield row, entries 4 to 6, that a later pair and C follow.
const nonterminal = 'FlightPublicationBlock.alt.cfg';
export default [
  { name: 'block-split-job', file: block,
    find: 'InJob == BlockStart <= reg /\\ reg < BlockEnd', replace: 'InJob == FALSE', property: 'BlockWhole' },
  { name: 'block-interior-stop', file: flush, module: block,
    find: "IF cap /\\ r THEN UNCHANGED <<dest>> /\\ fl' = fl",
    replace: "IF cap /\\ r THEN UNCHANGED <<dest>> /\\ fl' \\in {fl, next}",
    property: 'InteriorPressure' },
  { name: 'block-close-without-destination', file: flush, module: block,
    find: "closed' = (dest /\\ reg = NReg /\\ rq = <<>>)", replace: "closed' = (reg = NReg)",
    property: 'BlockNoClose' },
  { name: 'block-early-owner', file: flush, module: block,
    find: "rq' = rq \\o Chunks(reg + 1)",
    replace: "rq' = rq \\o Chunks(IF reg + 1 = NReg - 1 THEN NReg ELSE IF reg + 1 = NReg THEN NReg - 1 ELSE reg + 1)",
    property: 'OwnerAfterDefs' },
  { name: 'block-early-owner-nonterminal', file: flush, module: block, config: nonterminal,
    find: "rq' = rq \\o Chunks(reg + 1)",
    replace: "rq' = rq \\o Chunks(IF reg + 1 = 5 THEN 6 ELSE IF reg + 1 = 6 THEN 5 ELSE reg + 1)",
    property: 'OwnerAfterDefs' },
  { name: 'block-interior-stop-nonterminal', file: flush, module: block, config: nonterminal,
    find: "IF cap /\\ r THEN UNCHANGED <<dest>> /\\ fl' = fl",
    replace: "IF cap /\\ r THEN UNCHANGED <<dest>> /\\ fl' \\in {fl, next}",
    property: 'InteriorPressure' },
];
