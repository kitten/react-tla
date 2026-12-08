const projection = 'FlightSurplusSplitProjection.tla';
const client = 'FlightSurplusClient.tla';
const recordFile = 'FlightSurplusRecordSplit.tla';
const textFile = 'FlightSurplusTextSplit.tla';
const textReturn = 'FlightSurplusTextReturn.tla';
const recordReturn = 'FlightSurplusRecordReturn.tla';
// LLP 0155 B14. Both cfgs have one record item, the return writer and three
// calls, so one surplus call; the alternate cfgs check SplitTerminates.
const fastObject = '\\cup (IF qwobj = 0 THEN {} ELSE {qwobj})';
const writeIndex = 'PWi == Len(SelectSeq(CRows(dec), LAMBDA r : r.k \\in {"V", "Y"}))';
const lazyRow = 'eager == old.lis \\/ r.k = "V"';
const fair = 'PFairSpec == PSpec /\\ PService /\\ PClient /\\ PCalls /\\ PThens';
const noController = 'PFairSpec == PSpec /\\ PService /\\ PCalls /\\ PThens';
export default [
  { name: 'surplus-split-fast-path-object', file: projection, module: recordFile,
    find: fastObject,
    replace: `${fastObject} \\cup {qsites[k].obj : k \\in {k \\in 1 .. Len(qsites) : qsites[k].cell < 0}}`,
    property: 'SplitRefines' },
  { name: 'surplus-split-raw-write-index', file: projection, module: recordFile,
    find: writeIndex, replace: 'PWi == Min(qwi, NItems)', property: 'SplitRefines' },
  { name: 'surplus-split-extra-as-terminal', file: projection, module: recordFile,
    find: 'TCell == NItems + 1', replace: 'TCell == IF Len(qbuf) > NItems THEN Len(qbuf) ELSE NItems + 1', property: 'SplitRefines' },
  { name: 'surplus-split-ordinal-uncut', file: projection, module: recordFile,
    find: 'PRi == Min(Len(qsites), NItems + 1)', replace: 'PRi == Len(qsites)', property: 'SplitLaws' },
  { name: 'surplus-split-row-ignores-listener', file: client, module: recordFile,
    find: lazyRow, replace: 'eager == r.k \\in {"V", "Y"}', property: 'SplitListener' },
  { name: 'surplus-split-no-controller', file: recordFile, config: 'FlightSurplusRecordSplit.alt.cfg',
    find: fair, replace: noController, property: 'SplitTerminates' },
  { name: 'surplus-split-text-raw-write-index', file: projection, module: textFile,
    find: writeIndex, replace: 'PWi == Min(qwi, NItems)', property: 'SplitRefines' },
  { name: 'surplus-split-text-writer-as-ref', file: textReturn, module: textFile,
    find: 'WriterKind == "text"', replace: 'WriterKind == "ref"', property: 'SplitLaws' },
  { name: 'surplus-split-text-row-ignores-listener', file: client, module: textFile,
    find: lazyRow, replace: 'eager == r.k \\in {"V", "Y"}', property: 'SplitListener' },
  { name: 'surplus-split-text-no-controller', file: textFile, config: 'FlightSurplusTextSplit.alt.cfg',
    find: fair, replace: noController, property: 'SplitTerminates' },
  { name: 'surplus-split-short-program', file: recordReturn, module: recordFile,
    config: 'FlightSurplusRecordSplit.alt.cfg', find: 'K <- Calls', replace: 'K <- NItems',
    property: 'SplitTerminates' },
];
