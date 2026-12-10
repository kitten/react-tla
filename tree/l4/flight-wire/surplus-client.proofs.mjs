const client = 'FlightSurplusClient.tla';
const proof = 'FlightSurplusClientProof.tla';
// LLP 0176 B2-B3. Each mutant edits the live client or the word premise
// once and names the theorem that must fail.
export default {
  module: proof,
  deps: [
    { file: client, extends: 'EXTENDS Integers, Sequences', instances: ['FlightSurplusNext'] },
    { file: 'FlightSurplusNext.tla', extends: 'EXTENDS Integers, Sequences', assumption: "ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN" },
  ],
  extends: 'EXTENDS FlightSurplusClient, TLAPS',
  goal: 'THEOREM ClientRefines == ASSUME ClientConsts PROVE CSpec => SN!Spec',
  laws: [
    'WordNext(r) ==',
    '  /\\ r.k \\in {"V", "Y"} =>',
    '       /\\ ~HasK(drows, "C") /\\ SRows < M /\\ r.job = SRows + 1',
    '       /\\ (r.k = "Y") = (r.job \\in Recs) /\\ (r.k = "Y" => r.refs # {})',
    '  /\\ r.k = "W" => Ret # "none" /\\ ~HasK(drows, "W") /\\ ~HasK(drows, "C")',
    '  /\\ r.k = "C" =>',
    '       /\\ ~HasK(drows, "C") /\\ SRows = M /\\ (Ret # "none" => HasK(drows, "W"))',
    '       /\\ (r.refs # {}) = (Ret # "none") /\\ WRefsOKIn(drows, r)',
    '',
    "Input == Idle /\\ \\E r \\in RowT : WordNext(r) /\\ drows' = Append(drows, r) /\\ DispatchStep",
    'CInit == drows = <<>> /\\ QInit',
    'CNext == Input \\/ (ClientNext /\\ UNCHANGED drows)',
    'cvars == <<drows, qvars>>',
    'CSpec == CInit /\\ [][CNext]_cvars',
  ].join('\n'),
  premises: [
  {
    "file": "FlightSurplusClientProof.tla",
    "text": "ClientConsts ==\n  M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN\n\nRowT == [id : Nat, k : STRING, refs : SUBSET Nat, job : Nat, u : Nat]\nQCellT == [st : {\"pending\", \"resolved\", \"init\"}, row : RowT, lis : BOOLEAN, by : STRING,\n           rd : SUBSET Nat, obj : Nat, wr : Nat]\nQSiteT == [cell : Int, early : BOOLEAN, during : BOOLEAN, wc : Int, fin : BOOLEAN, obj : Nat]\n\nHasK(s, kind) == \\E i \\in 1 .. Len(s) : s[i].k = kind\n\\* The writer references that C does not name are read as the return\n\\* definitions for a record with definitions, or the text chunk for text.\nWRefsOKIn(s, r) ==\n  \\A i \\in 1 .. Len(s) : s[i].k = \"W\" => ((s[i].refs \\ r.refs # {}) <=> (Ret = \"text\" \\/ (Ret = \"ref\" /\\ RefHasDefs)))\n\nRowOKIn(s, r) =="
  },
  {
    "file": "FlightSurplusClient.tla",
    "text": "IsItemRow(r) == r.k \\in {\"V\", \"Y\"}\nSRows == Len(SelectSeq(drows, IsItemRow))\nSUSt == IF Ret = \"none\" THEN \"none\" ELSE qwst\n\nSN == INSTANCE"
  },
  {
    "file": "FlightSurplusClient.tla",
    "text": "Idle == qwake = -1 /\\ ~(qlatch /\\ qwi < Len(qbuf))\n\n"
  }
],
  mutants: [
    { name: 'premise-record-always-reads-definitions', file: proof,
      find: '((s[i].refs \\ r.refs # {}) <=> (Ret = "text" \\/ (Ret = "ref" /\\ RefHasDefs)))',
      replace: '((s[i].refs \\ r.refs # {}) <=> Ret \\in {"ref", "text"})', theorem: 'WriterRefs' },
    { name: 'client-fast-path-advances', file: client,
      find: '/\\ UNCHANGED <<qbuf, qcr>>', replace: "/\\ qcr' = qcr + 1 /\\ UNCHANGED qbuf", theorem: 'CallR' },
    { name: 'client-then-drops-listener', file: client,
      find: "/\\ qbuf' = [qbuf EXCEPT ![c + 1].lis = TRUE]", replace: "/\\ qbuf' = [qbuf EXCEPT ![c + 1].lis = FALSE]",
      theorem: 'ThenR' },
    { name: 'client-wake-end-keeps-index', file: client,
      find: "/\\ qwi' = IF qbump THEN qwi + 1 ELSE qwi", replace: "/\\ qwi' = qwi", theorem: 'EndWakeR' },
    { name: 'client-loop-before-latch', file: client,
      find: '/\\ qlatch /\\ qwake = -1 /\\ qwi < Len(qbuf)', replace: '/\\ qwake = -1 /\\ qwi < Len(qbuf)',
      theorem: 'LoopR' },
    { name: 'client-lazy-text', file: client,
      find: 'eager == old.lis \\/ r.k = "V"', replace: 'eager == old.lis', theorem: 'FillR' },
    { name: 'client-close-without-latch', file: client,
      find: "/\\ qlatch' = TRUE", replace: "/\\ qlatch' = qlatch", theorem: 'InputR' },
    { name: 'client-start-row-moves-cursor', file: client,
      find: 'CASE r.k = "X" -> UNCHANGED qvars',
      replace: "CASE r.k = \"X\" -> qcr' = qcr + 1 /\\ UNCHANGED <<qbuf, qwi, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs, qroot, qbad, qwobj>>",
      theorem: 'OtherDispatch' },
    { name: 'mapping-counts-definitions', file: client,
      find: 'IsItemRow(r) == r.k \\in {"V", "Y"}', replace: 'IsItemRow(r) == r.k \\in {"V", "Y", "T"}',
      theorem: 'InputR' },
    { name: 'mapping-text-as-record', file: client,
      find: '{<<IF Ret = "text" THEN "tdef" ELSE "rdef", 0>>}', replace: '{<<"rdef", 0>>}', theorem: 'RowFacts' },
    { name: 'premise-items-out-of-order', file: proof,
      find: '       /\\ ~HasK(drows, "C") /\\ SRows < M /\\ r.job = SRows + 1\n',
      replace: '       /\\ ~HasK(drows, "C") /\\ SRows < M\n', theorem: 'InputR' },
    { name: 'premise-writer-references-free', file: proof,
      find: '(Ret # "none" => HasK(drows, "W"))\n       /\\ (r.refs # {}) = (Ret # "none") /\\ WRefsOKIn(drows, r)\n\nInput',
      replace: '(Ret # "none" => HasK(drows, "W"))\n       /\\ (r.refs # {}) = (Ret # "none")\n\nInput', theorem: 'InputR' },
    { name: 'premise-writer-after-close', file: proof,
      find: '/\\ r.k = "W" => Ret # "none" /\\ ~HasK(drows, "W") /\\ ~HasK(drows, "C")',
      replace: '/\\ r.k = "W" => Ret # "none" /\\ ~HasK(drows, "W")', theorem: 'InputR' },
    { name: 'premise-input-in-wake', file: proof,
      find: 'Input == Idle /\\ ', replace: 'Input == ', theorem: 'StepR' },
  ],
};
