const proof = 'FlightEntryTransportProof.tla';
const transport = 'FlightEntryTransport.tla';
const live = 'FlightIteratorHintsFlush.tla';
// LLP 0176 B7. FlightIteratorHintsFlush does not load in the prover, so its
// Chunks, Lead and the body of Read are pinned by text to the same text in
// FlightEntryTransport. Each mutant edits the shared module or the proof once
// and names the theorem that must fail.
const readBody = "  /\\ rd < Len(wire) /\\ Lead(wire[rd + 1])\n  /\\ CASE wire[rd + 1][1] = \"H\" ->\n            /\\ rd' = rd + 1 /\\ disp' = Append(disp, wire[rd + 1][2])\n            /\\ UNCHANGED dec\n       [] wire[rd + 1][1] = \"R\" ->\n            /\\ rd' = rd + 1 /\\ dec' = Append(dec, wire[rd + 1][2])\n            /\\ UNCHANGED disp\n       [] OTHER ->\n            /\\ rd + 2 <= Len(wire) /\\ rd' = rd + 2\n            /\\ dec' = Append(dec, IF wire[rd + 2] = <<\"C\", wire[rd + 1][2]>>\n                                    THEN wire[rd + 1][2] ELSE 0)\n            /\\ UNCHANGED disp\n";
const chunks = "\nChunks(k) == IF k \\in RPair THEN <<<<\"P\", k>>, <<\"C\", k>>>> ELSE <<<<\"R\", k>>>>\n";
const lead = "\nLead(c) == c[1] # \"C\"\n";
export default {
  module: proof,
  deps: [
    { file: transport, extends: 'EXTENDS Naturals, Sequences' },
  ],
  extends: 'EXTENDS FlightEntryTransport, TLAPS',
  goal: "THEOREM TransportStep == ASSUME NEW s, NEW s2, NEW n, NEW n2, TOK(s, n), TStep(s, s2, n, n2)",
  laws: "ReadLaws ==\n  /\\ ReadOK'\n  /\\ wire[rd + 1][1] = \"H\" => dec' = dec\n  /\\ wire[rd + 1][1] # \"H\" => dec' = Append(dec, Len(dec) + 1)\n",
  premises: [
    { file: transport, text: '\nDRead ==\n' + readBody },
    { file: transport, text: chunks },
    { file: transport, text: lead },
    { file: transport, text: "\nTags == {\"H\", \"R\", \"P\", \"C\"}\nRegAt(w, p) == w[p][1] \\in {\"R\", \"P\"}\n\\* m is the ID of the last regular entry that starts in 1 .. n, or 0.\nLast(w, n, m) ==\n  \\/ m = 0 /\\ \\A q \\in 1 .. n : ~RegAt(w, q)\n  \\/ \\E q \\in 1 .. n : RegAt(w, q) /\\ w[q][2] = m /\\ \\A r \\in q + 1 .. n : ~RegAt(w, r)\n\\* Each regular entry is a pair exactly when it is in RPair, a header is\n\\* followed by its content unless it ends w, a content follows its header,\n\\* and the regular entries have the IDs 1, 2, ... in order.\nFramed(w) ==\n  \\A p \\in 1 .. Len(w) :\n    /\\ w[p] \\in Tags \\X (Nat \\ {0})\n    /\\ RegAt(w, p) => ((w[p][1] = \"P\") = (w[p][2] \\in RPair))\n    /\\ w[p][1] = \"P\" /\\ p < Len(w) => w[p + 1] = <<\"C\", w[p][2]>>\n    /\\ w[p][1] = \"C\" => p > 1 /\\ w[p - 1] = <<\"P\", w[p][2]>>\n    /\\ RegAt(w, p) => Last(w, p - 1, w[p][2] - 1)\n\\* w does not end inside a pair.\nWhole(w) == Len(w) = 0 \\/ w[Len(w)][1] # \"P\"\n\\* The read point: dec holds the IDs 1 .. Len(dec), and the last regular\n\\* entry of the first rd chunks of wire is Len(dec).\nReadOK ==\n  /\\ rd \\in 0 .. Len(wire) /\\ dec \\in Seq(Nat)\n  /\\ dec = [j \\in 1 .. Len(dec) |-> j] /\\ Last(wire, rd, Len(dec))\nChunk == Tags \\X (Nat \\ {0})\n\\* The IDs of the regular entries of w are at most n.\nBound(w, n) == \\A p \\in 1 .. Len(w) : RegAt(w, p) => w[p][2] <= n\n\\* The transport with the chunks s submitted after wire: the chunks are\n\\* framed, do not end inside a pair, and hold the regular entries 1 .. n,\n\\* and the client read point is in wire.\nTOK(s, n) ==\n  /\\ wire \\in Seq(Chunk) /\\ s \\in Seq(Chunk) /\\ n \\in Nat\n  /\\ Framed(wire \\o s) /\\ Whole(wire \\o s)\n  /\\ Last(wire \\o s, Len(wire \\o s), n) /\\ Bound(wire \\o s, n)\n  /\\ ReadOK\n\n\\* The transport steps from s and n to s2 and n2: a client read; a hint\n\\* chunk or the next regular entry submitted; the submitted chunks handed\n\\* to wire; or a step that changes none of them.\nTStep(s, s2, n, n2) ==\n  \\/ DRead /\\ wire' = wire /\\ s2 = s /\\ n2 = n\n  \\/ /\\ UNCHANGED <<wire, rd, dec>> /\\ n2 = n /\\ s2 # <<>>\n     /\\ s2[Len(s2)][2] \\in Nat \\ {0} /\\ s2 = Append(s, <<\"H\", s2[Len(s2)][2]>>)\n  \\/ UNCHANGED <<wire, rd, dec>> /\\ s2 = s \\o Chunks(n + 1) /\\ n2 = n + 1\n  \\/ wire' = wire \\o s /\\ s2 = <<>> /\\ n2 = n /\\ UNCHANGED <<rd, dec>>\n  \\/ UNCHANGED <<wire, rd, dec>> /\\ s2 = s /\\ n2 = n\n" },
  ],
  live: [
    { file: live, text: '\nRead ==\n' + readBody + "  /\\ UNCHANGED <<pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire,\n                 rendering, FlushVars>>\n" },
    { file: live, text: chunks },
    { file: live, text: lead },
  ],
  mutants: [
    // read edits: a hint read appends an entry; a single row read with the
    // next ID plus one; a pair content never matched
    { name: "entry-hint-adds-entry", file: transport,
      find: "/\\ UNCHANGED dec\n", replace: "/\\ dec' = Append(dec, 0)\n", theorem: "ReadOrder" },
    { name: "entry-row-id-shift", file: transport,
      find: "/\\ rd' = rd + 1 /\\ dec' = Append(dec, wire[rd + 1][2])",
      replace: "/\\ rd' = rd + 1 /\\ dec' = Append(dec, wire[rd + 1][2] + 1)", theorem: "ReadOrder" },
    { name: "entry-content-misframed", file: transport,
      find: 'IF wire[rd + 2] = <<"C", wire[rd + 1][2]>>', replace: 'IF FALSE', theorem: "ReadOrder" },
    // framing edits: the content before its header; no ID chain
    { name: "entry-pair-swapped", file: transport,
      find: 'THEN <<<<"P", k>>, <<"C", k>>>>', replace: 'THEN <<<<"C", k>>, <<"P", k>>>>', theorem: "AppendEntry" },
    { name: "entry-no-id-chain", file: transport,
      find: "    /\\ RegAt(w, p) => Last(w, p - 1, w[p][2] - 1)\n", replace: "    /\\ TRUE\n", theorem: "ReadOrder" },
    // transport edits: a hint inside a pair; a skipped ID; the submitted
    // chunks kept after the hand-over; no ID bound
    { name: "entry-hint-inside-pair", file: transport,
      find: "/\\ Framed(wire \\o s) /\\ Whole(wire \\o s)", replace: "/\\ Framed(wire \\o s)", theorem: "TransportStep" },
    { name: "entry-skip-id", file: transport,
      find: "s2 = s \\o Chunks(n + 1) /\\ n2 = n + 1", replace: "s2 = s \\o Chunks(n + 2) /\\ n2 = n + 2", theorem: "TransportStep" },
    { name: "entry-handover-keeps-sub", file: transport,
      find: "wire' = wire \\o s /\\ s2 = <<>>", replace: "wire' = wire \\o s /\\ s2 = s", theorem: "TransportStep" },
    { name: "entry-no-id-bound", file: transport,
      find: "/\\ Last(wire \\o s, Len(wire \\o s), n) /\\ Bound(wire \\o s, n)",
      replace: "/\\ Last(wire \\o s, Len(wire \\o s), n)", theorem: "ReadBound" },
  ],
};
