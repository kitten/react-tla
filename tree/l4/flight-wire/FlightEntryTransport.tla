-------------------------- MODULE FlightEntryTransport --------------------------
\* LLP 0176 B7: the chunks of a regular entry, the client read step and the
\* transport steps of the iterator transport. FlightIteratorHintsFlush has
\* the same text of Chunks, Lead and the body of Read, which
\* the historical TLAPS runner pinned. FlightEntryTransportProof records a historical
\* TLAPS result. Current credit is Transport and TransportSteps on the two
\* FlightEntryTransportLive profiles in R-110.
EXTENDS Naturals, Sequences

CONSTANT RPair \* regular entries that are header and content pairs
VARIABLES wire, rd, dec, disp

Chunks(k) == IF k \in RPair THEN <<<<"P", k>>, <<"C", k>>>> ELSE <<<<"R", k>>>>
\* A chunk that starts a row.
Lead(c) == c[1] # "C"

\* The client processes the next complete row. A text header frames the
\* next chunk as its content (ReactFlightClient.js:6211); any other chunk
\* there is misframed, which the model records as row 0.
DRead ==
  /\ rd < Len(wire) /\ Lead(wire[rd + 1])
  /\ CASE wire[rd + 1][1] = "H" ->
            /\ rd' = rd + 1 /\ disp' = Append(disp, wire[rd + 1][2])
            /\ UNCHANGED dec
       [] wire[rd + 1][1] = "R" ->
            /\ rd' = rd + 1 /\ dec' = Append(dec, wire[rd + 1][2])
            /\ UNCHANGED disp
       [] OTHER ->
            /\ rd + 2 <= Len(wire) /\ rd' = rd + 2
            /\ dec' = Append(dec, IF wire[rd + 2] = <<"C", wire[rd + 1][2]>>
                                    THEN wire[rd + 1][2] ELSE 0)
            /\ UNCHANGED disp

\* The framing of a chunk word w. A chunk is a hint, a single row, a pair
\* header or a pair content, with a positive ID. Position p starts a regular
\* entry when it holds a single row or a header.
Tags == {"H", "R", "P", "C"}
RegAt(w, p) == w[p][1] \in {"R", "P"}
\* m is the ID of the last regular entry that starts in 1 .. n, or 0.
Last(w, n, m) ==
  \/ m = 0 /\ \A q \in 1 .. n : ~RegAt(w, q)
  \/ \E q \in 1 .. n : RegAt(w, q) /\ w[q][2] = m /\ \A r \in q + 1 .. n : ~RegAt(w, r)
\* Each regular entry is a pair exactly when it is in RPair, a header is
\* followed by its content unless it ends w, a content follows its header,
\* and the regular entries have the IDs 1, 2, ... in order.
Framed(w) ==
  \A p \in 1 .. Len(w) :
    /\ w[p] \in Tags \X (Nat \ {0})
    /\ RegAt(w, p) => ((w[p][1] = "P") = (w[p][2] \in RPair))
    /\ w[p][1] = "P" /\ p < Len(w) => w[p + 1] = <<"C", w[p][2]>>
    /\ w[p][1] = "C" => p > 1 /\ w[p - 1] = <<"P", w[p][2]>>
    /\ RegAt(w, p) => Last(w, p - 1, w[p][2] - 1)
\* w does not end inside a pair.
Whole(w) == Len(w) = 0 \/ w[Len(w)][1] # "P"
\* The read point: dec holds the IDs 1 .. Len(dec), and the last regular
\* entry of the first rd chunks of wire is Len(dec).
ReadOK ==
  /\ rd \in 0 .. Len(wire) /\ dec \in Seq(Nat)
  /\ dec = [j \in 1 .. Len(dec) |-> j] /\ Last(wire, rd, Len(dec))
Chunk == Tags \X (Nat \ {0})
\* The IDs of the regular entries of w are at most n.
Bound(w, n) == \A p \in 1 .. Len(w) : RegAt(w, p) => w[p][2] <= n
\* The transport with the chunks s submitted after wire: the chunks are
\* framed, do not end inside a pair, and hold the regular entries 1 .. n,
\* and the client read point is in wire.
TOK(s, n) ==
  /\ wire \in Seq(Chunk) /\ s \in Seq(Chunk) /\ n \in Nat
  /\ Framed(wire \o s) /\ Whole(wire \o s)
  /\ Last(wire \o s, Len(wire \o s), n) /\ Bound(wire \o s, n)
  /\ ReadOK

\* The transport steps from s and n to s2 and n2: a client read; a hint
\* chunk or the next regular entry submitted; the submitted chunks handed
\* to wire; or a step that changes none of them.
TStep(s, s2, n, n2) ==
  \/ DRead /\ wire' = wire /\ s2 = s /\ n2 = n
  \/ /\ UNCHANGED <<wire, rd, dec>> /\ n2 = n /\ s2 # <<>>
     /\ s2[Len(s2)][2] \in Nat \ {0} /\ s2 = Append(s, <<"H", s2[Len(s2)][2]>>)
  \/ UNCHANGED <<wire, rd, dec>> /\ s2 = s \o Chunks(n + 1) /\ n2 = n + 1
  \/ wire' = wire \o s /\ s2 = <<>> /\ n2 = n /\ UNCHANGED <<rd, dec>>
  \/ UNCHANGED <<wire, rd, dec>> /\ s2 = s /\ n2 = n
=============================================================================
