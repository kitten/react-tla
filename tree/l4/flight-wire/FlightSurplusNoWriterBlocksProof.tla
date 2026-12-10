-------------------- MODULE FlightSurplusNoWriterBlocksProof --------------------
\* Safety over the actual submitted and decoded regular rows of BlocksSpec.
EXTENDS FlightTransportBindingProof, FlightYieldJobs
NW == INSTANCE FlightSurplusNoWriterRowProof
BP == INSTANCE FlightSubmittedBoundProof

Spans == {<<NW!EStart(a), NW!ELast(a)>> : a \in {a \in 1 .. NItems : NW!IsRec(a)}}
First(b) == b[1]
Last(b) == b[2]
InJob == \E b \in Spans : First(b) <= reg /\ reg < Last(b)

BlocksNext == Next /\ (InJob => Push \/ Read)
BlocksSpec == Init /\ [][BlocksNext]_vars

\* Only the live root and layout equalities are needed here. The byte and
\* capacity hypotheses of the live iterator and blocks are not used.
LayoutHyp == NRoot = 2 /\ NReg = NW!JobNReg /\ RPair = NW!JobRPair

Out == wire \o sub
SubIds == RIds(Out)
CRows(s) == NW!CRows(s)
YWire == CRows(SubIds)
DecRows == CRows(dec)
Authored == CRows([k \in 1 .. NW!JobNReg |-> k])

THEOREM Projects == BlocksSpec => Spec
<1>1 [BlocksNext]_vars => [Next]_vars BY DEF BlocksNext
<1> QED BY <1>1, PTL DEF BlocksSpec, Spec

LEMMA RegHyp == ASSUME LayoutHyp PROVE BP!RegHyp
BY NW!DoneNat, JobCount, JobRecs, JobOnce DEF LayoutHyp, BP!RegHyp

LEMMA RIdsAppend == ASSUME NEW w \in Seq(TR!Chunk), NEW c \in TR!Chunk
  PROVE RIds(Append(w, c)) = IF RTest(c) THEN Append(RIds(w), c[2]) ELSE RIds(w)
<1> DEFINE S == TR!Chunk
           r == SelectSeq(w, RTest)
<1>1 r \in Seq(S) BY SelType
<1>2 SelectSeq(Append(w,c), RTest) = IF RTest(c) THEN Append(r,c) ELSE r OBVIOUS
<1>3 SelectSeq(w, LAMBDA x : x[1] \in {"R", "P"}) = r BY DEF RTest
<1>4 SelectSeq(Append(w,c), LAMBDA x : x[1] \in {"R", "P"}) = SelectSeq(Append(w,c), RTest)
  BY DEF RTest
<1>5 RIds(w) = [k \in 1 .. Len(r) |-> r[k][2]] BY <1>3 DEF RIds
<1>6 CASE RTest(c)
  <2>1 RIds(Append(w,c)) = [k \in 1 .. Len(r)+1 |-> Append(r,c)[k][2]]
    BY <1>1, <1>2, <1>4, <1>6 DEF RIds
  <2>2 \A k \in 1 .. Len(r) : Append(r,c)[k] = r[k] BY <1>1
  <2>3 Append(r,c)[Len(r)+1] = c BY <1>1
  <2>4 \A k \in 1 .. Len(r) : r[k][2] \in Nat
    BY <1>1 DEF S, TR!Chunk
  <2>5 RIds(w) \in Seq(Nat) /\ Len(RIds(w)) = Len(r)
    BY <1>1, <1>5, <2>4
  <2>6 \A k \in 1 .. Len(r) : Append(RIds(w),c[2])[k] = r[k][2]
    BY <1>1, <1>5, <2>5
  <2>7 Append(RIds(w),c[2])[Len(r)+1] = c[2]
    BY <2>5
  <2>8 DOMAIN Append(RIds(w),c[2]) = 1 .. Len(r)+1
    BY <2>5
  <2>9 \A k \in 1 .. Len(r)+1 : Append(RIds(w),c[2])[k] = Append(r,c)[k][2]
    BY <1>1, <2>2, <2>3, <2>6, <2>7
  <2>10 c[2] \in Nat BY DEF TR!Chunk
  <2>11 Append(RIds(w),c[2]) \in Seq(Nat) /\ Len(Append(RIds(w),c[2])) = Len(r)+1
    BY <2>5, <2>10
  <2>12 Append(RIds(w),c[2]) = [k \in 1 .. Len(r)+1 |-> Append(r,c)[k][2]]
    BY <2>8, <2>9, <2>11
  <2> QED BY <1>6, <2>1, <2>12
<1>7 CASE ~RTest(c) BY <1>7, <1>2, <1>4, <1>5 DEF RIds
<1> QED BY <1>6, <1>7

IdOrder == SubIds = [k \in 1 .. NSub |-> k]

LEMMA OrderInit == Init => IdOrder
<1>1 SelectSeq(<<>>, RTest) = <<>> OBVIOUS
<1>2 SelectSeq(<<>>, LAMBDA c : c[1] \in {"R", "P"}) = <<>> BY <1>1 DEF RTest
<1> QED BY <1>2 DEF IdOrder, SubIds, Out, NSub, RIds, Init

LEMMA OrderStep == ASSUME TR!TOK(sub, NSub), IdOrder, TR!TStep(sub, sub', NSub, NSub')
  PROVE IdOrder'
<1>0 wire \in Seq(TR!Chunk) /\ sub \in Seq(TR!Chunk) /\ Out \in Seq(TR!Chunk) /\ NSub \in Nat
  BY DEF TR!TOK, Out
<1>1 CASE wire' = wire /\ sub' = sub /\ NSub' = NSub
  BY <1>1 DEF IdOrder, SubIds, Out
<1>2 CASE wire' = Out /\ sub' = <<>> /\ NSub' = NSub
  BY <1>0, <1>2 DEF IdOrder, SubIds, Out
<1>3 CASE wire' = wire /\ NSub' = NSub /\ sub' # <<>>
           /\ sub'[Len(sub')][2] \in Nat \ {0}
           /\ sub' = Append(sub, <<"H", sub'[Len(sub')][2]>>)
  <2> DEFINE h == <<"H", sub'[Len(sub')][2]>>
  <2>1 h \in TR!Chunk /\ ~RTest(h) BY <1>3 DEF TR!Chunk, TR!Tags, RTest
  <2>2 Out' = Append(Out, h) BY <1>0, <1>3, <2>1 DEF Out
  <2> QED BY <1>3, <2>1, <2>2, <1>0, RIdsAppend DEF IdOrder, SubIds
<1>4 CASE wire' = wire /\ sub' = sub \o TR!Chunks(NSub + 1) /\ NSub' = NSub + 1
  <2> DEFINE n == NSub + 1
             h == IF n \in RPair THEN <<"P", n>> ELSE <<"R", n>>
             c == <<"C", n>>
  <2>1 h \in TR!Chunk /\ c \in TR!Chunk /\ RTest(h) /\ ~RTest(c)
    BY <1>0 DEF TR!Chunk, TR!Tags, RTest
  <2>2 Out' = IF n \in RPair THEN Append(Append(Out,h),c) ELSE Append(Out,h)
    BY <1>0, <1>4, <2>1 DEF Out, TR!Chunks
  <2>3 Append(Out,h) \in Seq(TR!Chunk) BY <1>0, <2>1
  <2>4 SubIds' = Append(SubIds,n) BY <1>0, <2>1, <2>2, <2>3, RIdsAppend DEF SubIds
  <2>5 SubIds \in Seq(Nat) /\ Len(SubIds) = NSub /\ \A k \in 1 .. NSub : SubIds[k] = k
    BY <1>0 DEF IdOrder
  <2>6 Append(SubIds,n) = [k \in 1 .. n |-> k] BY <1>0, <2>5
  <2> QED BY <1>4, <2>4, <2>6 DEF IdOrder
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF TR!TStep, Out

LEMMA OrderAlways == Spec => []IdOrder
<1>1 Spec => /\ [](TR!TOK(sub, NSub))
             /\ [][TR!TStep(sub, sub', NSub, NSub')]_vars
  BY LiveBinding
<1>2 IdOrder /\ UNCHANGED vars => IdOrder' BY DEF IdOrder, SubIds, Out, NSub, vars
<1>3 IdOrder /\ TR!TOK(sub, NSub) /\ [TR!TStep(sub, sub', NSub, NSub')]_vars => IdOrder'
  BY <1>2, OrderStep
<1> QED BY <1>1, <1>3, OrderInit, PTL DEF Spec

LEMMA CountBound == ASSUME BP!QInv, BP!RegHyp, TR!TOK(sub, NSub)
  PROVE NSub \in 0 .. NReg
<1>1 BP!TR!TOK(sub, NSub) = TR!TOK(sub, NSub)
  BY DEF BP!TR!TOK, TR!TOK, BP!TR!Framed, TR!Framed, BP!TR!Whole, TR!Whole,
    BP!TR!Last, TR!Last, BP!TR!Bound, TR!Bound, BP!TR!ReadOK, TR!ReadOK,
    BP!TR!Chunk, TR!Chunk, BP!TR!Tags, TR!Tags, BP!TR!RegAt, TR!RegAt
<1>2 NSub <= reg /\ reg <= NReg BY <1>1, BP!SubmittedBound
<1> QED BY <1>2 DEF TR!TOK, BP!QInv, BP!RegHyp

LEMMA RowsPrefix == ASSUME NEW m \in 0 .. NW!JobNReg
  PROVE CRows([k \in 1 .. m |-> k]) = SubSeq(Authored, 1, m)
<1> DEFINE f == [k \in 1 .. NW!JobNReg |-> NW!CRow(k)]
           S == {NW!CRow(k) : k \in 1 .. NW!JobNReg}
<1>1 f \in Seq(S) /\ Authored = f BY NW!DoneNat, JobCount, JobRecs, JobOnce DEF Authored, CRows, NW!CRows
<1>0 NW!JobNReg \in Nat BY NW!DoneNat, JobCount, JobRecs, JobOnce
<1>4 Len(f) = NW!JobNReg /\ m \in Nat BY <1>0
<1>2 SubSeq(f, 1, m) \in Seq(S) /\ Len(SubSeq(f, 1, m)) = m BY <1>1, <1>4
<1>3 \A j \in 1 .. m : SubSeq(f, 1, m)[j] = NW!CRow(j) BY <1>1, <1>4
<1> QED BY <1>1, <1>2, <1>3 DEF CRows, NW!CRows

RowSafety ==
  /\ NSub \in 0 .. NW!JobNReg
  /\ Len(YWire) = NSub /\ Len(DecRows) = Len(dec) /\ Len(dec) <= NSub
  /\ YWire = SubSeq(Authored, 1, NSub)
  /\ DecRows = SubSeq(YWire, 1, Len(dec))
  /\ NW!LR!InvOf(YWire, NW!LR!ItAt(NSub), FALSE, NW!LR!DnAt(NSub), DecRows)

LEMMA RowsAtState == ASSUME IdOrder, TR!TOK(sub, NSub), NSub \in 0 .. NW!JobNReg
  PROVE RowSafety
<1>1 /\ Len(dec) <= NSub
     /\ DecRows = SubSeq([k \in 1 .. NSub |-> NW!CRow(k)], 1, Len(dec))
  BY TR!Dispatched DEF DecRows, CRows, NW!CRows
<1>2 YWire = [k \in 1 .. NSub |-> NW!CRow(k)] /\ Len(YWire) = NSub
  BY DEF IdOrder, YWire, CRows, NW!CRows
<1>3 YWire = SubSeq(Authored, 1, NSub)
  BY RowsPrefix DEF IdOrder, YWire
<1>4 NW!LR!InvOf(YWire, NW!LR!ItAt(NSub), FALSE, NW!LR!DnAt(NSub), <<>>)
  BY <1>3, NW!NoWriterWord, JobCount, JobRecs, JobOnce DEF Authored, CRows, NW!LR!WdAt
<1>5 /\ DecRows = SubSeq(YWire, 1, Len(dec))
     /\ Len(DecRows) = Len(dec) /\ DecRows \in Seq(NW!LR!RowT)
  <2>1 YWire \in Seq(NW!LR!RowT) BY <1>4 DEF NW!LR!InvOf
  <2>2 Len(dec) \in 0 .. Len(YWire)
    BY <1>1, <1>2 DEF TR!TOK, TR!ReadOK
  <2> QED BY <1>1, <1>2, <2>1, <2>2
<1> QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF RowSafety, NW!LR!InvOf

THEOREM LiveRows == ASSUME LayoutHyp PROVE BlocksSpec => []RowSafety
<1>1 Spec => [](TR!TOK(sub, NSub)) BY LiveBinding
<1>2 Spec => []BP!QInv
  <2>1 BP!RegHyp BY RegHyp
  <2>2 BP!Spec => []BP!QInv BY <2>1, BP!BoundAlways, PTL
  <2>3 Spec => BP!Spec
    <3>1 Init <=> BP!Init BY DEF Init, BP!Init
    <3>2 (UNCHANGED vars) <=> (UNCHANGED BP!vars) BY DEF vars, BP!vars
    <3>3 Next <=> BP!Next
      BY DEF Next, BP!Next, StartRender, BP!StartRender, Call, BP!Call, RootRow, BP!RootRow,
        Push, BP!Push, Pipe, BP!Pipe, Begin, BP!Begin, HintEntry, BP!HintEntry,
        HintDone, BP!HintDone, RegEntry, BP!RegEntry, RegDone, BP!RegDone, End, BP!End,
        Drain, BP!Drain, Read, BP!Read, FlushVars, BP!FlushVars, QueueRow, BP!QueueRow,
        Idle, BP!Idle, Key, BP!Key, Live, BP!Live, Chunks, BP!Chunks,
        Entry, BP!Entry, Rets, BP!Rets, Run, BP!Run, After, BP!After, Bytes, BP!Bytes,
        Direct, BP!Direct, HB, BP!HB, PB, BP!PB, RB, BP!RB, Len100, BP!Len100,
        Width, BP!Width, Lead, BP!Lead
    <3>4 [Next]_vars => [BP!Next]_BP!vars BY <3>2, <3>3
    <3> QED BY <3>1, <3>4, PTL DEF Spec, BP!Spec
  <2> QED BY <2>2, <2>3, PTL
<1>3 BP!QInv /\ TR!TOK(sub, NSub) /\ IdOrder => RowSafety
  BY CountBound, RegHyp, RowsAtState DEF LayoutHyp
<1> QED BY Projects, <1>1, <1>2, <1>3, OrderAlways, PTL

THEOREM LayoutAndUnits == ASSUME LayoutHyp
  PROVE /\ NReg = NW!LR!ER!RetStart /\ NReg = NW!LR!ER!Done
        /\ \A k \in 1 .. NReg : NW!CRow(k).u = Len(Chunks(k))
<1>1 NReg = NW!LR!ER!RetStart /\ NReg = NW!LR!ER!Done
  BY NW!SameBounds, JobCount, JobRecs, JobOnce DEF LayoutHyp
<1>2 \A k \in 1 .. NReg : NW!CRow(k).u = Len(Chunks(k))
  <2> SUFFICES ASSUME NEW k \in 1 .. NReg PROVE NW!CRow(k).u = Len(Chunks(k))
    OBVIOUS
  <2>1 NReg >= 3 /\ NReg \in Nat BY NW!DoneNat, JobCount, JobRecs, JobOnce DEF LayoutHyp
  <2>2 k \in 3 .. NReg - 1 \/ k \in {1, 2, NReg} BY <2>1
  <2>3 k \in {1, 2, NReg} => Len(Chunks(k)) = 1
    BY <2>1 DEF LayoutHyp, NW!JobRPair, Chunks
  <2>4 NW!Chunks(k) = Chunks(k) BY DEF NW!Chunks, Chunks
  <2> QED BY <2>2, <2>3, <2>4 DEF LayoutHyp, NW!CRow, NW!CRowT, NW!CRowOf, NW!Row
<1> QED BY <1>1, <1>2
=============================================================================
