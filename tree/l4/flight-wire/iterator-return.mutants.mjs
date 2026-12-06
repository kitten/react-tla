const ret = 'FlightIteratorReturn.tla';
const flush = 'FlightIteratorHintsFlush.tla';
export default [
  { name: 'iterator-return-split-job', file: ret,
    find: 'InJob == reg = Writer', replace: 'InJob == FALSE', property: 'WriterWithDone' },
  { name: 'iterator-return-done-first', file: flush, module: ret,
    find: "rq' = rq \\o Chunks(reg + 1)",
    replace: "rq' = rq \\o Chunks(IF reg + 1 = NReg - 1 THEN NReg ELSE IF reg + 1 = NReg THEN NReg - 1 ELSE reg + 1)",
    property: 'WriterBeforeDone' },
];
