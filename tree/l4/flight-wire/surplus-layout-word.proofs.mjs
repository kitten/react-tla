const proof = 'FlightSurplusLayoutWordProof.tla';
const word = 'FlightSurplusWordProof.tla';
const premise = 'FlightSurplusClientProof.tla';
const layout = 'FlightItemLayoutProof.tla';
// LLP 0176 B6. The imported proof modules must be checked entries with these
// goals. Each mutant edits the entry row map, the layout widths or the
// hypotheses once and names the theorem that must fail.
export default {
  module: proof,
  instances: ['FlightItemLayoutProof'],
  deps: [
    { file: word, extends: 'EXTENDS FlightSurplusClientProof' },
    { file: premise, extends: 'EXTENDS FlightSurplusClient, TLAPS' },
    { file: 'FlightSurplusClient.tla', extends: 'EXTENDS Integers, Sequences', instances: ['FlightSurplusNext'] },
    { file: 'FlightSurplusNext.tla', extends: 'EXTENDS Integers, Sequences',
      assumption: "ASSUME SurplusConsts == M \\in Nat /\\ Recs \\subseteq 1 .. M /\\ Ret \\in {\"none\", \"plain\", \"ref\", \"text\"} /\\ K \\in Nat /\\ RefHasDefs \\in BOOLEAN" },
    { file: layout, extends: 'EXTENDS FlightItemLayout, TLAPS' },
    { file: 'FlightItemLayout.tla', extends: 'EXTENDS Naturals' },
  ],
  extends: 'EXTENDS FlightSurplusWordProof',
  goal: "THEOREM LayoutWord == ASSUME LayoutWordConsts PROVE WriterConsts /\\ \\A n \\in 0 .. Done : PrefixOK(n)",
  laws: "ItemWidth(a) == IF a \\in Recs THEN PW(a) + 1 ELSE 1\nLP == INSTANCE FlightItemLayoutProof WITH N <- M, Width <- ItemWidth\n\nRow(id, k, refs, job, u) == [id |-> id, k |-> k, refs |-> refs, job |-> job, u |-> u]\nStream == 1\nRObj == M + 1\nEStart(a) == LP!EStart(a)\nELast(a) == LP!ELast(a)\nItemOf(k) == LP!ItemOf(k)\nRetStart == EStart(M + 1)\nWriter == RetStart + RetP\nDone == IF Ret = \"none\" THEN Writer ELSE Writer + 1\nIsItemEntry(k) == k \\in 3 .. RetStart - 1\nIsOwner(k) == IsItemEntry(k) /\\ ItemOf(k) \\in Recs /\\ k = ELast(ItemOf(k))\nIsRetDef(k) == k \\in RetStart .. Writer - 1\nRetId(k) == U + k - RetStart + 1\nRetIdSet == {U + j : j \\in 1 .. RetP}\nCRefs == IF Ret = \"none\" THEN {} ELSE {U}\n\n\\* The hypotheses: the client constants, a record of at least one\n\\* definition, and return definitions exactly for text or a ref with definitions,\n\\* natural IDs and units, and the writer references of the entry rows.\nLayoutWordConsts ==\n  /\\ ClientConsts\n  /\\ \\A a \\in Recs : PW(a) \\in Nat /\\ PW(a) >= 1\n  /\\ RetP \\in Nat /\\ (RetP # 0) = (Ret = \"text\" \\/ (Ret = \"ref\" /\\ RefHasDefs))\n  /\\ U \\in Nat /\\ \\A k \\in Nat : DefId(k) \\in Nat /\\ Units(k) \\in Nat\n  /\\ WR = RetIdSet /\\ CR = CRefs\n\n\\* The row of entry k, and the entry word with its producer state after n\n\\* entries: the next job ordinal, W pushed, and C pushed.\nEntryRow(k) ==\n  IF k = 1 THEN Row(Stream, \"X\", {}, 0, 1)\n  ELSE IF k = 2 THEN Row(0, \"M0\", {}, 0, 1)\n  ELSE IF IsRetDef(k) THEN Row(RetId(k), \"T\", {}, RObj, 2)\n  ELSE IF k = Writer /\\ Ret # \"none\" THEN Row(U, \"W\", RetIdSet, RObj, 1)\n  ELSE IF k = Done THEN Row(Stream, \"C\", CRefs, RObj, 1)\n  ELSE IF ~IsItemEntry(k) THEN Row(0, \"bad\", {}, 0, 0)\n  ELSE IF ItemOf(k) \\notin Recs THEN Row(Stream, \"V\", {}, ItemOf(k), Units(k))\n  ELSE IF IsOwner(k)\n    THEN Row(Stream, \"Y\", {DefId(m) : m \\in EStart(ItemOf(k)) .. k - 1}, ItemOf(k), Units(k))\n    ELSE Row(DefId(k), \"T\", {}, ItemOf(k), Units(k))\nEW == [k \\in 1 .. Done |-> EntryRow(k)]\nItAt(n) ==\n  IF n >= RetStart THEN M + 1\n  ELSE IF n < 3 THEN 1\n  ELSE IF n = ELast(ItemOf(n)) THEN ItemOf(n) + 1\n  ELSE ItemOf(n)\nWdAt(n) == Ret # \"none\" /\\ n >= Writer\nDnAt(n) == n >= Done",
  uses: [
    { file: word, goal: 'THEOREM ProducerRefines == ASSUME ClientConsts, WriterConsts PROVE PCSpec => SN!Spec' },
    { file: layout, goal: 'THEOREM Layout == ASSUME LayoutConsts PROVE LayoutLaws' },
  ],
  premises: [
    { file: proof, text: "CONSTANTS\n  PW(_),    \\* the definitions of record item a; P(a) of the live producers\n  RetP,     \\* the return definitions\n  U,        \\* the ID of the writer row\n  DefId(_), \\* the ID of the item definition at entry k\n  Units(_)  \\* the pending units of the item row or definition at entry k\n" },
    { file: proof, text: "PrefixOK(n) == InvOf(SubSeq(EW, 1, n), ItAt(n), WdAt(n), DnAt(n), <<>>)\n" },
    { file: word, text: "WordNextOn(s, r) ==\n  /\\ r.k \\in {\"V\", \"Y\"} =>\n       /\\ ~HasK(s, \"C\") /\\ ItemsOf(s) < M /\\ r.job = ItemsOf(s) + 1\n       /\\ (r.k = \"Y\") = (r.job \\in Recs) /\\ (r.k = \"Y\" => r.refs # {})\n  /\\ r.k = \"W\" => Ret # \"none\" /\\ ~HasK(s, \"W\") /\\ ~HasK(s, \"C\")\n  /\\ r.k = \"C\" =>\n       /\\ ~HasK(s, \"C\") /\\ ItemsOf(s) = M /\\ (Ret # \"none\" => HasK(s, \"W\"))\n       /\\ (r.refs # {}) = (Ret # \"none\") /\\ WRefsOKIn(s, r)\n\n\\* Every row of pw meets WordNext over the rows pushed before it.\nCert(s) == \\A n \\in 0 .. Len(s) - 1 : WordNextOn(SubSeq(s, 1, n), s[n + 1])\n\n\\* The invariant over a pushed word s, a job ordinal it, the W and C flags\n\\* wd and dn, and a dispatched word d.\nInvOf(s, it, wd, dn, d) ==\n  /\\ s \\in Seq(RowT) /\\ d \\in Seq(RowT) /\\ it \\in 1 .. M + 1\n  /\\ wd \\in BOOLEAN /\\ dn \\in BOOLEAN\n  /\\ ItemsOf(s) = it - 1\n  /\\ (HasK(s, \"W\") <=> wd) /\\ (HasK(s, \"C\") <=> dn)\n  /\\ wd => Ret # \"none\" /\\ it = M + 1\n  /\\ dn => it = M + 1 /\\ (Ret # \"none\" => wd)\n  /\\ \\A i \\in 1 .. Len(s) : s[i].k = \"W\" => s[i].refs = WR\n  /\\ Len(d) <= Len(s) /\\ d = SubSeq(s, 1, Len(d))\n  /\\ Cert(s)\n" },
  ],
  mutants: [
    { name: "layout-word-text-as-record", file: proof,
      find: "ELSE IF ItemOf(k) \\notin Recs THEN Row(Stream, \"V\"",
      replace: "ELSE IF ItemOf(k) \\notin Recs THEN Row(Stream, \"Y\"", theorem: "EntryStep" },
    { name: "layout-word-owner-without-definitions", file: proof,
      find: "Row(Stream, \"Y\", {DefId(m) : m \\in EStart(ItemOf(k)) .. k - 1}",
      replace: "Row(Stream, \"Y\", {DefId(m) : m \\in k .. k - 1}", theorem: "EntryStep" },
    { name: "layout-word-text-job-shift", file: proof,
      find: "Row(Stream, \"V\", {}, ItemOf(k), Units(k))",
      replace: "Row(Stream, \"V\", {}, ItemOf(k) + 1, Units(k))", theorem: "EntryStep" },
    { name: "layout-word-writer-close-references", file: proof,
      find: "Row(U, \"W\", RetIdSet, RObj, 1)",
      replace: "Row(U, \"W\", CRefs, RObj, 1)", theorem: "EntryStep" },
    { name: "layout-word-writer-entry-as-definition", file: proof,
      find: "IsRetDef(k) == k \\in RetStart .. Writer - 1",
      replace: "IsRetDef(k) == k \\in RetStart .. Writer", theorem: "EntryStep" },
    { name: "layout-word-no-close-entry", file: proof,
      find: "Done == IF Ret = \"none\" THEN Writer ELSE Writer + 1",
      replace: "Done == Writer", theorem: "Shape" },
    { name: "layout-word-record-width-short", file: proof,
      find: "ItemWidth(a) == IF a \\in Recs THEN PW(a) + 1 ELSE 1",
      replace: "ItemWidth(a) == IF a \\in Recs THEN PW(a) ELSE 1", theorem: "EntryStep" },
    { name: "layout-word-empty-record", file: proof,
      find: "PW(a) \\in Nat /\\ PW(a) >= 1\n  /\\ RetP",
      replace: "PW(a) \\in Nat\n  /\\ RetP", theorem: "EntryStep" },
    { name: "layout-word-plain-return-definitions", file: proof,
      find: "  /\\ RetP \\in Nat /\\ (RetP # 0) = (Ret = \"text\" \\/ (Ret = \"ref\" /\\ RefHasDefs))",
      replace: "  /\\ RetP \\in Nat /\\ (RetP # 0) = (Ret \\in {\"text\", \"plain\"} \\/ (Ret = \"ref\" /\\ RefHasDefs))", theorem: "Consts" },
  ],
};
