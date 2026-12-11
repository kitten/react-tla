const file = 'FlightRootBlobOwed.tla';
const alt = 'FlightRootBlobOwed.alt.cfg';

export default [
  { name: 'root-blob-early-grant', file, find: 'CASE r = Model("direct")',
    replace: 'CASE r = Root', property: 'HolderSafety' },
  { name: 'root-blob-early-writable-close', file, find: '/\\ NoTasks /\\ closed\'',
    replace: '/\\ terminal /\\ closed\'', property: 'HolderSafety' },
  { name: 'root-blob-drop-terminal', file, config: alt, find: 'r[1] \\in {"Y", "C"}',
    replace: 'r[1] = "Y"', property: 'TerminalSafety' },
  { name: 'root-blob-loop-reuses-terminal', module: file, file: 'FlightSurplusClient.tla',
    find: 'Fill(qwi, UndefRow, "loop")', replace: 'Fill(qwi, qbuf[M + 1].row, "loop")',
    property: 'SurplusSafety' },
  { name: 'root-blob-unserved-eof', file, find: '/\\ WF_vars(ReceiveEOF)',
    replace: '', property: 'OwedCompletion' },
  { name: 'root-blob-unserved-attachment', file, config: alt,
    find: '\\A k \\in 1..Calls : WF_vars(Attach(k))',
    replace: '\\A k \\in 1..(Calls - 1) : WF_vars(Attach(k))', property: 'OwedCompletion' },
  ...['mixed', 'late', 'promise'].map(kind => ({
    name: 'root-blob-witness-' + kind, file, find: 'Witness == "off"',
    replace: 'Witness == "' + kind + '"', property: 'ExcludeWitness',
  })),
];
