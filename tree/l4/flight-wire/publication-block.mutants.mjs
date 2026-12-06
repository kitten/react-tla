const block = 'FlightPublicationBlock.tla';
const flush = 'FlightIteratorHintsFlush.tla';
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
];
