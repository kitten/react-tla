const module = 'FlightSurplusReturnSplit.tla';
const client = 'FlightSurplusClient.tla';
const alt = 'FlightSurplusReturnSplit.alt.cfg';
// LLP 0155 B17. Both cfgs have one record item, the plain writer and three
// calls, so one surplus call; the alternate cfg checks SplitTerminates.
const certObjs = 'CertObjs == {qbuf[c].obj : c \\in {c \\in ItemCells : IsRec(c) /\\ qbuf[c].st = "init"}}';
const fair = 'PFairSpec == PSpec /\\ PService /\\ PClient /\\ PCalls /\\ PThens';
export default [
  { name: 'surplus-return-split-terminal-object', file: module,
    find: certObjs,
    replace: `${certObjs}\n  \\cup (IF Len(qbuf) > NItems /\\ qbuf[NItems + 1].st = "init" THEN {qbuf[NItems + 1].obj} ELSE {})`,
    property: 'SplitRefines' },
  { name: 'surplus-return-split-raw-write-index', file: module,
    find: 'PWi == Len(SelectSeq(CRows(dec), LAMBDA r : r.k \\in {"V", "Y"}))',
    replace: 'PWi == Min(qwi, NItems)', property: 'SplitRefines' },
  { name: 'surplus-return-split-extra-as-terminal', file: module,
    find: 'TCell == NItems + 1', replace: 'TCell == IF Len(qbuf) > NItems THEN Len(qbuf) ELSE NItems + 1',
    property: 'SplitRefines' },
  { name: 'surplus-return-split-ordinal-uncut', file: module,
    find: 'PRi == Min(Len(qsites), NItems + 1)', replace: 'PRi == Len(qsites)', property: 'SplitLaws' },
  { name: 'surplus-return-split-row-ignores-listener', file: client, module,
    find: 'eager == old.lis \\/ r.k = "V"', replace: 'eager == r.k \\in {"V", "Y"}',
    property: 'SplitListener' },
  { name: 'surplus-return-split-no-controller', file: module, config: alt,
    find: fair, replace: 'PFairSpec == PSpec /\\ PService /\\ PCalls /\\ PThens',
    property: 'SplitTerminates' },
  { name: 'surplus-return-split-short-program', file: 'FlightSurplusReturn.tla', module, config: alt,
    find: 'K <- Calls', replace: 'K <- NItems', property: 'SplitTerminates' },
];
