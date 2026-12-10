---- MODULE RootWrittenOrdinal ----
EXTENDS RootOccurrenceIds, RootLiveAllocation
LOCAL D == INSTANCE RootOrdinalStatic

\* Use the live run's FiniteSets instance. The set being counted is
\* exactly the pure deletion prefix; no imported cardinality equality
\* is needed in this one-run statement.
WrittenRank(input,j) == 1 + Cardinality(D!Prefix(input,j - 1))
WrittenAt(input,w,n) ==
  /\ DOMAIN w = D!Prefix(input,n)
  /\ \A s \in DOMAIN w : \E j \in D!Idx(n) : D!Symbol(input,j) = s
                                         /\ D!FirstAt(input,j,D!Idx(n))
  /\ \A j \in D!Idx(n) : D!FirstAt(input,j,D!Idx(n)) =>
                           w[D!Symbol(input,j)] = WrittenRank(input,j)

\* One run, at its own cut. In particular Cut = NF is the completed
\* occurrence prefix needed for the full-input deletion theorem.
LEMMA WrittenInterface ==
  ASSUME CP, OccurrenceIds, NEW n \in Nat, Cut = n, n \in 0 .. NF
  PROVE WrittenAt(in,ws,n)
<1>1. \A j \in 1 .. NF : A!Order[j] = D!Slot(j)
  BY DEF A!Order, D!Slot, CP
<1>2. \A j \in 1 .. NF : At(j) = D!Symbol(in,j)
  BY <1>1 DEF At, SourceSym, C!B!Sym, D!Symbol, D!SourceSym, D!Desc
<1>3. ASSUME NEW k \in 0 .. n PROVE Prefix(k) = D!Prefix(in,k)
  <2>1. NF \in Int /\ k \in Int BY <1>3 DEF CP
  <2>2. \A j \in 1 .. k : j \in 1 .. NF BY <2>1
  <2>3. \A j \in 1 .. k : At(j) = D!Symbol(in,j) BY <1>2, <2>2
  <2>. QED BY <2>3 DEF Prefix, D!Prefix, D!Idx
<1>4. ASSUME NEW j \in 1 .. n
      PROVE /\ First(j) <=> D!FirstAt(in,j,D!Idx(n))
            /\ Ordinal(j) = WrittenRank(in,j)
  <2>0. j \in Int /\ NF \in Int BY <1>4 DEF CP
  <2>a. \A i \in 1 .. (j - 1) : i \in 1 .. n /\ i < j BY <2>0
  <2>b. \A i \in 1 .. n : i < j => i \in 1 .. (j - 1) BY <2>0
  <2>1. j \in 1 .. NF /\ j - 1 \in 0 .. n /\ (1 .. (j - 1)) = {i \in 1 .. n : i < j}
    BY <1>4, <2>0, <2>a, <2>b
  <2>2. Prefix(j - 1) = D!Prefix(in,j - 1) BY <1>3, <2>1
  <2>3. D!Symbol(in,j) \notin D!Prefix(in,j - 1) <=>
        \A i \in 1 .. n : i < j => D!Desc(in,i) # D!Desc(in,j)
    BY <2>1 DEF D!Prefix, D!Idx, D!Symbol, D!SourceSym
  <2>4. At(j) = D!Symbol(in,j) BY <1>2, <2>1
  <2>5. First(j) <=> D!FirstAt(in,j,D!Idx(n))
    BY <2>2, <2>3, <2>4 DEF First, D!FirstAt, D!Idx
  <2>6. Ordinal(j) = WrittenRank(in,j) BY <2>2 DEF Ordinal, WrittenRank
  <2>. QED BY <2>5, <2>6
<1>5. Exact(ws,n) BY DEF OccurrenceIds
<1>6. n \in 0 .. n BY <1>5
<1>7. DOMAIN ws = D!Prefix(in,n) BY <1>3, <1>5, <1>6 DEF Exact
<1>8. \A j \in 1 .. n : At(j) = D!Symbol(in,j)
  <2>1. NF \in Int BY DEF CP
  <2>2. \A j \in 1 .. n : j \in 1 .. NF BY <2>1
  <2>. QED BY <1>2, <2>2
<1>9. \A s \in DOMAIN ws :
    \E j \in D!Idx(n) : D!Symbol(in,j) = s /\ D!FirstAt(in,j,D!Idx(n))
  BY <1>4, <1>5, <1>8 DEF Exact, D!Idx
<1>a. \A j \in D!Idx(n) :
    D!FirstAt(in,j,D!Idx(n)) => ws[D!Symbol(in,j)] = WrittenRank(in,j)
  BY <1>4, <1>5, <1>8 DEF Exact, D!Idx
<1>. QED BY <1>7, <1>9, <1>a DEF WrittenAt

THEOREM LiveWrittenInterface ==
  ASSUME CP
  PROVE Spec => [](Cut = NF => WrittenAt(in,ws,NF))
<1>1. Spec => []OccurrenceIds BY LiveOccurrenceIds
<1>2. OccurrenceIds /\ Cut = NF => WrittenAt(in,ws,NF)
  BY WrittenInterface DEF CP
<1>. QED BY <1>1, <1>2, PTL
LEMMA CardinalityInstance ==
  ASSUME NEW S
  PROVE D!Cardinality(S) = Cardinality(S)
BY DEF D!Cardinality, Cardinality

LEMMA WrittenRankExact ==
  ASSUME NEW input, NEW j
  PROVE WrittenRank(input,j) = D!RankAt(input,j)
BY CardinalityInstance DEF WrittenRank, D!RankAt

THEOREM WrittenAtExact ==
  ASSUME NEW input, NEW w, NEW n, WrittenAt(input,w,n)
  PROVE D!ExactWritten(input,w,n)
<1>1. \A j \in D!Idx(n) : w[D!Symbol(input,j)] = WrittenRank(input,j)
                           => w[D!Symbol(input,j)] = D!RankAt(input,j)
  BY WrittenRankExact
<1>. QED BY <1>1 DEF WrittenAt, D!ExactWritten

THEOREM LiveExactWritten ==
  ASSUME CP
  PROVE Spec => [](Cut = NF => D!ExactWritten(in,ws,NF))
<1>1. WrittenAt(in,ws,NF) => D!ExactWritten(in,ws,NF) BY WrittenAtExact
<1>. QED BY LiveWrittenInterface, <1>1, PTL

\* Static sg alignment once both maps cover their full inputs.
\* Does not construct a paired run or establish RowP, K3/K4 or Q62.
THEOREM FullWrittenAlignment ==
  ASSUME NEW n \in Nat, NEW m \in Nat, NEW pool, NEW input, NEW sel,
         D!Input(n,pool,input), D!Ordered(n,sel), DOMAIN sel = D!Idx(m),
         D!IsFiniteSet(pool), D!FirstClosed(n,input,sel),
         NEW bw, NEW sw, WrittenAt(input,bw,n), WrittenAt(D!Small(input,sel),sw,m),
         NEW j \in D!Keep(sel)
  PROVE /\ D!Symbol(input,j) \in DOMAIN bw \cap DOMAIN sw
        /\ bw[D!Symbol(input,j)] \in DOMAIN D!Sg(n,input,sel)
        /\ sw[D!Symbol(input,j)] = D!Sg(n,input,sel)[bw[D!Symbol(input,j)]]
<1>1. D!ExactWritten(input,bw,n) BY WrittenAtExact
<1>2. D!ExactWritten(D!Small(input,sel),sw,m) BY WrittenAtExact
<1>. QED BY <1>1, <1>2, D!WrittenAlignment

CursorBound == rcur <= NF + 1

LEMMA CursorBoundStep ==
  ASSUME CP, HI, Capture, CursorBound, [Next]_vars
  PROVE CursorBound'
<1>1. CASE CallerStep
  <2>1. CASE C!R3686
    <3>1. cpc = "R3686" /\ rcur' = rcur + 1 BY <2>1 DEF C!R3686
    <3>2. Writing BY <3>1 DEF Writing
    <3>3. ~Complete BY <3>2 DEF Capture, CursorOK
    <3>4. rcur \in Int /\ NF \in Int BY DEF HI, HP, CP
    <3>. QED BY <3>1, <3>3, <3>4 DEF Complete, CursorBound
  <2>2. CASE ~C!R3686
    <3>1. UNCHANGED rcur BY <1>1, <2>2, CallerShape
    <3>. QED BY <3>1 DEF CursorBound
  <2>. QED BY <2>1, <2>2
<1>2. CASE ~CallerStep
  <2>1. UNCHANGED rcur
    BY <1>2 DEF Next, Producer, Client, Sched, BeginWalk, Begin, EndWalk, FlushImp, FlushReg,
      BeginRow, ClientStep, EndClient, BeginRead, Finished, vars, callerV
  <2>. QED BY <2>1 DEF CursorBound
<1>. QED BY <1>1, <1>2

LEMMA LiveCursorBound ==
  ASSUME CP
  PROVE Spec => []CursorBound
<1>1. Spec => [](HI /\ Capture) BY CaptureSpec
<1>2. Init => CursorBound BY DEF Init, CP, CursorBound
<1>3. HI /\ Capture /\ CursorBound /\ [Next]_vars => CursorBound'
  BY CursorBoundStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec

LEMMA CompleteCut ==
  ASSUME CP, HI, Capture, Complete, CursorBound
  PROVE Cut = NF
<1>1. rcur \in Int /\ NF \in Int BY DEF CP, HI, HP
<1>2. rcur - 1 = NF BY <1>1 DEF Complete, CursorBound
<1>3. ~Writing BY DEF Capture, CursorOK
<1>4. ~CurrentWritten BY <1>3 DEF CurrentWritten, Writing
<1>. QED BY <1>2, <1>4 DEF Cut

\* Snapshot of the actual parser row, at any parse state, including entry.
OrdinalRow(input,w,n,row) == D!OrdinalRow(input,w,n,row)

LEMMA FrozenSlot ==
  ASSUME CP, HI, Complete, StoredSource, NEW j \in 1 .. NF
  PROVE Text[j] = <<D!Slot(j), <<"$", ws[D!Symbol(in,j)]>>>>
<1>1. Keys(Captured.toks,NF) /\ SourceToken(j)
  BY CapturedKeys, CapturedSourceToken
<1>2. Text[j] = <<A!Order[j], C!B!ById(ws[SourceSym(A!Order[j])])>>
  BY <1>1, EncodeSourceReference DEF Text, SourceToken
<1>3. A!Order[j] = D!Slot(j) BY DEF CP, A!Order, D!Slot
<1>4. SourceSym(A!Order[j]) = D!Symbol(in,j)
  BY <1>3 DEF SourceSym, C!B!Sym, D!Symbol, D!SourceSym, D!Desc
<1>. QED BY <1>2, <1>3, <1>4 DEF C!B!ById

LEMMA ParseOrdinalRow ==
  ASSUME CP, HI, RowIdentity, StoredSource, dpc \in ParseS,
         Cut = NF => D!ExactWritten(in,ws,NF), Capture, CursorBound
  PROVE Complete /\ prow = Text /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow)
<1>1. Complete /\ prow = Text BY DEF RowIdentity
<1>2. Cut = NF BY <1>1, CompleteCut
<1>3. DOMAIN prow = 1 .. NF BY <1>1 DEF Text, EncRowH
<1>4. IsSq(prow) BY DEF HI, HC, RowGood
<1>5. DOMAIN prow = 1 .. Len(prow) /\ Len(prow) \in Nat BY <1>4, SqLen
<1>6. Len(prow) = NF
  <2>1. NF \in Nat \ {0} BY DEF CP
  <2>2. NF \in DOMAIN prow BY <1>3, <2>1
  <2>3. Len(prow) \in Nat \ {0} BY <1>5, <2>2
  <2>4. Len(prow) \in DOMAIN prow BY <1>5, <2>3
  <2>. QED BY <1>3, <1>5, <2>2, <2>4
<1>7. \A j \in D!Idx(NF) : prow[j] = <<D!Slot(j), <<"$", ws[D!Symbol(in,j)]>>>>
  BY <1>1, FrozenSlot DEF D!Idx
<1>. QED BY <1>1, <1>2, <1>3, <1>6, <1>7 DEF OrdinalRow, D!OrdinalRow, D!Idx

THEOREM LiveParseOrdinalRow ==
  ASSUME CP
  PROVE Spec => [](dpc \in ParseS =>
    Complete /\ prow = Text /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow))
<1>1. Spec => [](HI /\ Capture /\ RowIdentity /\ StoredSource /\ CursorBound)
  BY CaptureSpec, LiveRowIdentity, TokenSourceSpec, LiveCursorBound, PTL DEF TokenSource
<1>2. Spec => [](Cut = NF => D!ExactWritten(in,ws,NF)) BY LiveExactWritten
<1>3. HI /\ Capture /\ RowIdentity /\ StoredSource /\ CursorBound /\
       (Cut = NF => D!ExactWritten(in,ws,NF)) /\ dpc \in ParseS =>
       Complete /\ prow = Text /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow)
  BY ParseOrdinalRow
<1>. QED BY <1>1, <1>2, <1>3, PTL

\* The row retained by the actual P1344 transition, not just its active slot.
THEOREM LiveP1344OrdinalRow ==
  ASSUME CP
  PROVE Spec => [](P1344 => Len(prow') = NF /\ OrdinalRow(in,ws,NF,prow'))
<1>1. P1344 => dpc \in ParseS /\ UNCHANGED prow BY DEF P1344, ParseS
<1>2. P1344 /\ (dpc \in ParseS =>
        Complete /\ prow = Text /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow))
      => Len(prow') = NF /\ OrdinalRow(in,ws,NF,prow') BY <1>1
<1>. QED BY <1>2, LiveParseOrdinalRow, PTL

\* Bounds on the actual map, supplied by the producer invariant.
LEMMA WrittenMapIds ==
  ASSUME HI
  PROVE D!MapIds(ws)
<1>1. \A s \in DOMAIN ws : ws[s] \in SymH BY DEF HI, HP
<1>. QED BY <1>1, SymHEnum DEF D!MapIds

THEOREM LiveBoundedOrdinalRow ==
  ASSUME CP
  PROVE Spec => [](dpc \in ParseS =>
    Complete /\ IsList(prow) /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow) /\ D!MapIds(ws))
<1>1. Spec => []HI BY HSpec
<1>2. HI /\ dpc \in ParseS => IsList(prow) /\ D!MapIds(ws)
  BY WrittenMapIds DEF HI, HC, RowGood, IsSq, Range, IsList, LElems
<1>. QED BY <1>1, <1>2, LiveParseOrdinalRow, PTL


\* The row is a constant expression when input and n are constants.
CanonicalWritten(input,n) ==
  [s \in D!Prefix(input,n) |->
    D!RankAt(input, CHOOSE j \in D!Idx(n) :
      D!Symbol(input,j) = s /\ D!FirstAt(input,j,D!Idx(n)))]

CanonicalRow(input,n) ==
  [j \in D!Idx(n) |-> <<D!Slot(j),
    <<"$", CanonicalWritten(input,n)[D!Symbol(input,j)]>>>>]

LEMMA ExactCanonicalEntry ==
  ASSUME NEW input, NEW n, NEW w, D!ExactWritten(input,w,n),
         NEW s \in D!Prefix(input,n)
  PROVE w[s] = CanonicalWritten(input,n)[s]
<1> DEFINE j == CHOOSE k \in D!Idx(n) :
                  D!Symbol(input,k) = s /\ D!FirstAt(input,k,D!Idx(n))
<1>1. s \in DOMAIN w BY DEF D!ExactWritten
<1>2. j \in D!Idx(n) /\ D!Symbol(input,j) = s /\ D!FirstAt(input,j,D!Idx(n))
  BY <1>1 DEF D!ExactWritten, j
<1>3. w[s] = D!RankAt(input,j) BY <1>2 DEF D!ExactWritten
<1>. QED BY <1>3 DEF CanonicalWritten, j

LEMMA AuthoredCanonicalRow ==
  ASSUME prow = Text, OrdinalRow(in,ws,NF,prow)
  PROVE prow = CanonicalRow(in,NF)
<1>1. D!ExactWritten(in,ws,NF) BY DEF OrdinalRow, D!OrdinalRow
<1>2. ASSUME NEW j \in D!Idx(NF)
      PROVE prow[j] = <<D!Slot(j), <<"$", CanonicalWritten(in,NF)[D!Symbol(in,j)]>>>>
  <2>1. D!Symbol(in,j) \in D!Prefix(in,NF) BY <1>2 DEF D!Prefix
  <2>2. ws[D!Symbol(in,j)] = CanonicalWritten(in,NF)[D!Symbol(in,j)]
    BY <1>1, <2>1, ExactCanonicalEntry
  <2>. QED BY <1>2, <2>2 DEF OrdinalRow, D!OrdinalRow
<1>3. prow = [j \in D!Idx(NF) |-> prow[j]]
  BY DEF Text, EncRowH, D!Idx
<1>. QED BY <1>2, <1>3 DEF CanonicalRow

THEOREM LiveCanonicalParseRow ==
  ASSUME CP
  PROVE Spec => [](dpc = "P1344" => prow = CanonicalRow(in,NF))
<1>1. dpc = "P1344" /\
        (dpc \in ParseS => Complete /\ prow = Text /\ Len(prow) = NF /\ OrdinalRow(in,ws,NF,prow))
      => prow = CanonicalRow(in,NF)
  BY AuthoredCanonicalRow DEF ParseS
<1>. QED BY <1>1, LiveParseOrdinalRow, PTL

THEOREM LiveFixedParseRow ==
  ASSUME CP, NEW CONSTANT input, NEW CONSTANT fixedRow,
         fixedRow = CanonicalRow(input,NF)
  PROVE Spec /\ [](in = input) => [](dpc = "P1344" => prow = fixedRow)
<1>1. in = input /\ (dpc = "P1344" => prow = CanonicalRow(in,NF))
      => (dpc = "P1344" => prow = fixedRow)
  OBVIOUS
<1>. QED BY <1>1, LiveCanonicalParseRow, PTL

====
