-------------------- MODULE FlightSurplusDispatchBridgeProof --------------------
\* LLP 0176 B8: a checked TLAPS proof that joins B6 and B7. Under the live
\* row hypotheses, a transport state with n submitted entries and the bound
\* n <= Done is a producer state of LLP 0178: the first n live entry rows are
\* the pushed word, and the rows of the decoded IDs are the dispatched word.
\* No live module is loaded. Checked by the historical TLAPS runner.
EXTENDS FlightSurplusLiveRowProof

CONSTANTS NCalls, Repeats, NReg, NRoot, RPair, Accepting, View, HBytes, HDirect,
  PBytes, RBytes, RDirect, Prefix, Gap
VARIABLES pc, seen, reg, ids, hq, rq, hpush, piped, dest, closed, wire, rd, disp,
  dec, rendering, fl, st, cap, sub, acc, hstop, bst, wbdiff

TR == INSTANCE FlightEntryTransportProof
BP == INSTANCE FlightSubmittedBoundProof

\* A prefix of a word given by a row map is given by the same map.
LEMMA PrefixOf == ASSUME NEW G(_), NEW d \in Nat, NEW m \in 0 .. d
  PROVE SubSeq([k \in 1 .. d |-> G(k)], 1, m) = [k \in 1 .. m |-> G(k)]
<1> DEFINE f == [k \in 1 .. d |-> G(k)]
           g == [k \in 1 .. m |-> G(k)]
<1>1 f \in Seq({G(k) : k \in 1 .. d}) OBVIOUS
<1>2 SubSeq(f, 1, m) \in Seq({G(k) : k \in 1 .. d}) /\ Len(SubSeq(f, 1, m)) = m BY <1>1
<1>3 \A j \in 1 .. m : SubSeq(f, 1, m)[j] = f[j] /\ f[j] = G(j) BY <1>1
<1>4 g \in Seq({G(k) : k \in 1 .. d}) /\ Len(g) = m OBVIOUS
<1> QED BY <1>2, <1>3, <1>4

\* The transport state of BP is the transport state of TR.
LEMMA SameTOK == ASSUME NEW n PROVE BP!TR!TOK(sub, n) = TR!TOK(sub, n)
BY DEF BP!TR!TOK, TR!TOK, BP!TR!Framed, TR!Framed, BP!TR!Whole, TR!Whole, BP!TR!Last,
  TR!Last, BP!TR!Bound, TR!Bound, BP!TR!ReadOK, TR!ReadOK, BP!TR!Chunk, TR!Chunk,
  BP!TR!Tags, TR!Tags, BP!TR!RegAt, TR!RegAt

\* The live entry word, and the rows of the decoded entry IDs.
LW == [k \in 1 .. ER!Done |-> ER!EntryRow(k)]
DRows == [j \in 1 .. Len(dec) |-> ER!EntryRow(dec[j])]

THEOREM Bridge == ASSUME LiveRowConsts, NEW s, NEW n, TR!TOK(s, n), n <= ER!Done
  PROVE /\ WriterConsts /\ Len(dec) <= n
        /\ DRows = SubSeq(LW, 1, Len(dec))
        /\ InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows)
<1>1 n \in Nat /\ ER!Done \in Nat /\ dec \in Seq(Nat)
  <2>1 Done \in Nat BY LiveConsts, Shape
  <2> QED BY <2>1, SameDone DEF TR!TOK, TR!ReadOK
<1>2 /\ Len(dec) <= n
     /\ DRows = SubSeq([k \in 1 .. n |-> ER!EntryRow(k)], 1, Len(dec))
  BY TR!Dispatched DEF DRows
<1>3 WriterConsts /\ InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), <<>>)
  BY <1>1, LiveWord DEF LW
<1> DEFINE L == Len(dec)
           S == SubSeq(LW, 1, n)
<1>4 L \in 0 .. n BY <1>1, <1>2
<1>5 n \in 0 .. ER!Done BY <1>1
<1>6 S = [k \in 1 .. n |-> ER!EntryRow(k)] /\ Len(S) = n
  BY <1>1, <1>5, PrefixOf DEF LW
<1>7 DRows = [j \in 1 .. L |-> ER!EntryRow(j)]
  BY <1>1, <1>2, <1>4, PrefixOf
<1>8 SubSeq(S, 1, L) = [j \in 1 .. L |-> ER!EntryRow(j)]
  BY <1>1, <1>4, <1>6, PrefixOf
<1>9 SubSeq(LW, 1, L) = [j \in 1 .. L |-> ER!EntryRow(j)]
  <2>1 L \in 0 .. ER!Done BY <1>1, <1>4
  <2> QED BY <1>1, <2>1, PrefixOf DEF LW
<1>10 S \in Seq(RowT) BY <1>3 DEF InvOf
<1>11 DRows \in Seq(RowT)
  <2>1 \A j \in 1 .. L : ER!EntryRow(j) \in RowT
    <3> SUFFICES ASSUME NEW j \in 1 .. L PROVE ER!EntryRow(j) \in RowT OBVIOUS
    <3>1 j \in 1 .. n BY <1>1, <1>4
    <3>2 S[j] \in RowT BY <1>6, <1>10, <3>1
    <3> QED BY <1>6, <3>1, <3>2
  <2> QED BY <1>4, <1>7, <2>1
<1>12 Len(DRows) = L BY <1>4, <1>7
<1> QED BY <1>2, <1>3, <1>4, <1>6, <1>7, <1>8, <1>9, <1>11, <1>12 DEF InvOf

\* Along the live Spec, with NReg = Done, every transport state over sub is
\* a producer state: the first n live entry rows are pushed and the rows of
\* the decoded IDs are dispatched.
THEOREM Joined == ASSUME LiveRowConsts, BP!RegHyp, NReg = ER!Done
  PROVE BP!Spec => [](\A n : TR!TOK(sub, n) =>
                        InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows))
<1>1 BP!Spec => []BP!QInv BY BP!BoundAlways
<1>2 BP!QInv => \A n : TR!TOK(sub, n) =>
                  InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows)
  <2> SUFFICES ASSUME BP!QInv, NEW n, TR!TOK(sub, n)
        PROVE InvOf(SubSeq(LW, 1, n), ItAt(n), WdAt(n), DnAt(n), DRows)
    OBVIOUS
  <2>1 n <= reg /\ reg <= NReg BY SameTOK, BP!SubmittedBound
  <2>2 n \in Nat /\ reg \in Nat /\ NReg \in Nat BY DEF TR!TOK, BP!QInv, BP!RegHyp
  <2>3 n <= ER!Done BY <2>1, <2>2
  <2> QED BY <2>3, Bridge
<1> QED BY <1>1, <1>2, PTL
=============================================================================
