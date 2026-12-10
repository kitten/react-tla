-------------------- MODULE FlightSurplusPlainCompositionProof --------------------
\* LLP 0176 B12: the plain product's safety slice and live prefix certificate.
EXTENDS FlightTransportBindingProof, FlightYieldJobs

CONSTANTS Want, Calls

Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* The layout facts of the blocks are proved in FlightItemLayoutProof.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == Lay!ELast(a)
Writer == EStart(NItems + 1)
Done == Writer + 1
RetNReg == Done
ItemOf(k) == Lay!ItemOf(k)
IsOwner(k) == k \in 3 .. Writer - 1 /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
RetRPair == {k \in 3 .. Writer - 1 : ~IsOwner(k)}
Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}
\* Every job of several entries: the blocks, and the writer row with C.
Jobs == Spans \cup {<<Writer, Done>>}

InBlock == \E b \in Spans : b[1] <= reg /\ reg < b[2]
\* Some job has pushed a strict nonempty prefix of its entries.
InJob == InBlock \/ reg = Writer

U == 2 + PTotal
DefId(k) == 1 + Cardinality({m \in 3 .. k : m \in RetRPair /\ IsRec(ItemOf(m))})
CRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF k = Writer THEN Row(U, "W", {}, NItems + 1, 1)
  ELSE IF k = Done THEN Row(Stream, "C", {U}, NItems + 1, 1)
  ELSE IF k \notin 3 .. Writer - 1 THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ~IsRec(ItemOf(k)) THEN Row(Stream, "V", {}, ItemOf(k), Len(Chunks(k)))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k),
               Len(Chunks(k)))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Len(Chunks(k)))
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

VARIABLES
  cl,    \* client cells: [st, row (the entry read into it, or 0), val, lis]
  cw,    \* write index of the controller
  cr,    \* read index of the consumer
  alloc, \* objects the client has made
  chk,   \* definition entries the client has initialized
  cbad,  \* a record cell initialized before one of its definitions, or a
         \* definition entry read twice
  wst    \* client chunk of the writer ID: "none", "resolved", "init", "missing"
cvars == <<cl, cw, cr, alloc, chk, cbad, wst>>
dvars == <<vars, cvars>>

DInit ==
  /\ Init
  /\ cl = <<>> /\ cw = 0 /\ cr = 0 /\ alloc = 0 /\ chk = {} /\ cbad = FALSE
  /\ wst = "none"

JobNext == Next /\ (InJob => Push \/ Read)

VARIABLES qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
          qroot, qbad, qwobj
qvars == <<qbuf, qwi, qcr, qlatch, qsites, qobjs, qwake, qbump, qdefs, qwst, qwrefs,
           qroot, qbad, qwobj>>
zvars == <<dvars, qvars>>

RecItems == {i \in 1 .. NItems : IsRec(i)}
\* The witness that ExcludeWitness excludes; each witness mutant names one.
CWitness == "off"
SC == INSTANCE FlightSurplusClient WITH
        drows <- CRows(dec), M <- NItems, Recs <- RecItems, Ret <- "plain", K <- Calls,
        WitnessKind <- CWitness

CInit == DInit /\ SC!QInit
\* A producer, transport or decoder step of FlightReturnDemand, with its own
\* client unchanged. A Read waits until no client step runs, and the client
\* dispatches the row that it appends.
CLift(Act) == Act /\ UNCHANGED cvars /\ (rd' # rd => SC!Idle) /\ SC!DispatchStep
CNext == CLift(JobNext) \/ (SC!ClientNext /\ UNCHANGED dvars)
CSpec == CInit /\ [][CNext]_zvars

\* Project initialization and steps, including product stutters.
THEOREM PlainInit == CInit => Init
BY DEF CInit, DInit

THEOREM PlainStep == CNext => [Next]_vars
BY DEF CNext, CLift, JobNext, dvars

THEOREM PlainCore == CSpec => Spec
<1>1 [CNext]_zvars => [Next]_vars BY PlainStep DEF zvars, dvars
<1> QED BY PlainInit, <1>1, PTL DEF CSpec, Spec

THEOREM PlainBinding == CSpec => /\ [](TR!TOK(sub, NSub))
                                  /\ [][TR!TStep(sub, sub', NSub, NSub')]_vars
BY PlainCore, LiveBinding

\* Tie the submitted count to the actual ordered IDs, not just a prefix
\* of the same length. Only regular submissions extend this sequence.
LEMMA IdsAppend == ASSUME NEW w \in Seq(TR!Chunk), NEW c \in TR!Chunk
  PROVE RIds(Append(w, c)) = IF RTest(c) THEN Append(RIds(w), c[2]) ELSE RIds(w)
<1> DEFINE r == SelectSeq(w, RTest)
           t == SelectSeq(Append(w, c), RTest)
<1>1 r \in Seq(TR!Chunk) BY SelType
<1>2 t = IF RTest(c) THEN Append(r, c) ELSE r OBVIOUS
<1>3 RIds(w) = [k \in 1 .. Len(r) |-> r[k][2]]
     /\ RIds(Append(w, c)) = [k \in 1 .. Len(t) |-> t[k][2]]
  BY DEF RIds, RTest
<1>4 CASE ~RTest(c) BY <1>2, <1>3, <1>4
<1>5 CASE RTest(c)
  <2>1 Len(RIds(w)) = Len(r) BY <1>1, <1>3
  <2>2 Len(t) = Len(r) + 1 /\ t[Len(t)] = c
       /\ \A j \in 1 .. Len(r) : t[j] = r[j]
    BY <1>1, <1>2, <1>5
  <2> DEFINE v == Append(RIds(w), c[2])
  <2>3 RIds(w) \in Seq(Nat) BY <1>1, <1>3 DEF TR!Chunk, TR!Tags
  <2>4 c[2] \in Nat BY DEF TR!Chunk, TR!Tags
  <2>5 v \in Seq(Nat) /\ Len(v) = Len(t)
    /\ v[Len(t)] = c[2] /\ \A j \in 1 .. Len(r) : v[j] = RIds(w)[j]
    BY <2>1, <2>2, <2>3, <2>4
  <2>6 \A j \in 1 .. Len(t) : v[j] = t[j][2]
    BY <1>3, <2>2, <2>5
  <2> QED BY <1>3, <1>5, <2>5, <2>6
<1> QED BY <1>4, <1>5

LEMMA IdsEntry == ASSUME NEW w \in Seq(TR!Chunk), NEW m \in Nat
  PROVE RIds(w \o TR!Chunks(m + 1)) = Append(RIds(w), m + 1)
<1> DEFINE k == m + 1
<1>0 TR!Chunks(k) \in Seq(TR!Chunk) BY ChunksType DEF k, Chunks, TR!Chunks
<1>1 CASE k \in RPair
  <2> DEFINE p == <<"P", k>>
             c == <<"C", k>>
  <2>1 TR!Chunks(k) = <<p, c>> BY <1>1 DEF TR!Chunks, p, c
  <2>2 p \in TR!Chunk /\ c \in TR!Chunk BY <1>0, <2>1
  <2>3 RTest(p) /\ ~RTest(c) BY DEF p, c, RTest
  <2>4 w \o TR!Chunks(k) = Append(Append(w, p), c) /\ Append(w, p) \in Seq(TR!Chunk)
    BY <2>1, <2>2
  <2> QED BY <2>2, <2>3, <2>4, IdsAppend DEF p, k
<1>2 CASE k \notin RPair
  <2>1 TR!Chunks(k) = <<<<"R", k>>>> BY <1>2 DEF TR!Chunks
  <2>2 <<"R", k>> \in TR!Chunk BY <1>0, <2>1
  <2>3 RTest(<<"R", k>>) BY DEF RTest
  <2>4 w \o TR!Chunks(k) = Append(w, <<"R", k>>) BY <2>1, <2>2
  <2> QED BY <2>2, <2>3, <2>4, IdsAppend DEF k
<1> QED BY <1>1, <1>2

IdsInOrder == RIds(wire \o sub) = [k \in 1 .. NSub |-> k]

LEMMA StepIds == ASSUME TR!TOK(sub, NSub), TR!TStep(sub, sub', NSub, NSub'), IdsInOrder
  PROVE IdsInOrder'
<1> DEFINE w == wire \o sub
           v == wire' \o sub'
           n == NSub
<1>1 wire \in Seq(TR!Chunk) /\ sub \in Seq(TR!Chunk) /\ w \in Seq(TR!Chunk) /\ n \in Nat
  BY DEF TR!TOK
<1>2 CASE v = w BY <1>2 DEF IdsInOrder, NSub
<1>3 CASE /\ UNCHANGED wire /\ n' = n /\ sub' # <<>>
          /\ sub'[Len(sub')][2] \in Nat \ {0}
          /\ sub' = Append(sub, <<"H", sub'[Len(sub')][2]>>)
  <2> DEFINE h == <<"H", sub'[Len(sub')][2]>>
  <2>1 h \in TR!Chunk /\ ~RTest(h) BY <1>3 DEF TR!Chunk, TR!Tags, RTest
  <2>2 v = Append(w, h) BY <1>1, <1>3, <2>1
  <2> QED BY <1>3, <1>1, <2>1, <2>2, IdsAppend DEF IdsInOrder
<1>4 CASE UNCHANGED wire /\ sub' = sub \o TR!Chunks(n + 1) /\ n' = n + 1
  <2>1 TR!Chunks(n + 1) \in Seq(TR!Chunk) BY <1>1 DEF TR!Chunks, TR!Chunk, TR!Tags
  <2>2 v = w \o TR!Chunks(n + 1) BY <1>1, <1>4, <2>1
  <2> DEFINE d == [k \in 1 .. n |-> k]
  <2>3a d \in Seq(Nat) /\ Len(d) = n BY <1>1 DEF d
  <2>3 Append(d, n + 1) = [k \in 1 .. n + 1 |-> k] BY <2>3a, TR!AppendIds DEF d
  <2> QED BY <1>1, <1>4, <2>2, <2>3, IdsEntry DEF IdsInOrder, d
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF TR!TStep

THEOREM PlainSubmittedIds == CSpec => []IdsInOrder
<1>1 Init => IdsInOrder
  <2>1 Init => wire \o sub = <<>> BY DEF Init
  <2>2 RIds(<<>>) = <<>>
    <3>1 SelectSeq(<<>>, LAMBDA c : c[1] \in {"R", "P"}) = <<>> OBVIOUS
    <3> QED BY <3>1 DEF RIds
  <2> QED BY <2>1, <2>2 DEF IdsInOrder, NSub
<1>2 TR!TOK(sub, NSub) /\ [TR!TStep(sub, sub', NSub, NSub')]_vars /\ IdsInOrder => IdsInOrder'
  BY StepIds DEF vars, IdsInOrder, NSub
<1> QED BY PlainCore, <1>1, <1>2, PlainBinding, PTL DEF Spec

PR == INSTANCE FlightSurplusPlainRowProof WITH K <- Calls
BP == INSTANCE FlightSubmittedBoundProof

LEMMA SameSpec == BP!Spec = Spec
BY DEF BP!Spec, Spec, BP!Init, Init, BP!Next, Next, BP!vars, vars,
  BP!StartRender, StartRender, BP!Call, Call, BP!RootRow, RootRow,
  BP!Push, Push, BP!Pipe, Pipe, BP!Begin, Begin,
  BP!HintEntry, HintEntry, BP!HintDone, HintDone,
  BP!RegEntry, RegEntry, BP!RegDone, RegDone, BP!End, End,
  BP!Drain, Drain, BP!Read, Read, BP!QueueRow, QueueRow,
  BP!Entry, Entry, BP!Run, Run, BP!After, After, BP!Rets, Rets,
  BP!Width, Width, BP!Idle, Idle, BP!FlushVars, FlushVars,
  BP!Live, Live, BP!Key, Key, BP!Chunks, Chunks, BP!Bytes, Bytes,
  BP!Direct, Direct, BP!HB, HB, BP!PB, PB, BP!RB, RB,
  BP!Len100, Len100, BP!Lead, Lead

LEMMA SameTOK == ASSUME NEW n PROVE BP!TR!TOK(sub, n) = TR!TOK(sub, n)
BY DEF BP!TR!TOK, TR!TOK, BP!TR!Framed, TR!Framed, BP!TR!Whole, TR!Whole, BP!TR!Last,
  TR!Last, BP!TR!Bound, TR!Bound, BP!TR!ReadOK, TR!ReadOK, BP!TR!Chunk, TR!Chunk,
  BP!TR!Tags, TR!Tags, BP!TR!RegAt, TR!RegAt

LEMMA SameLayout == Lay!EStartF = PR!Lay!EStartF
<1>1 \A a : ItemWidth(a) = PR!ItemWidth(a) BY DEF ItemWidth, PR!ItemWidth, IsRec, PR!IsRec, P, PR!P
<1>2 \A g, a : Lay!Body(g, a) = PR!Lay!Body(g, a) BY <1>1 DEF Lay!Body, PR!Lay!Body
<1> QED BY <1>2 DEF Lay!EStartF, PR!Lay!EStartF

LEMMA SameRows == Done = PR!Done /\ \A k : CRow(k) = PR!CRow(k)
<1>1 /\ Writer = PR!Writer /\ Done = PR!Done
     /\ \A a : EStart(a) = PR!EStart(a) /\ ELast(a) = PR!ELast(a)
     /\ \A k : ItemOf(k) = PR!ItemOf(k)
  BY SameLayout DEF Writer, PR!Writer, Done, PR!Done, EStart, PR!EStart, ELast, PR!ELast,
    Lay!EStart, PR!Lay!EStart, Lay!ELast, PR!Lay!ELast, ItemOf, PR!ItemOf, Lay!ItemOf, PR!Lay!ItemOf
<1>2 RetRPair = PR!RetRPair /\ \A k : IsOwner(k) = PR!IsOwner(k)
  BY <1>1 DEF RetRPair, PR!RetRPair, IsOwner, PR!IsOwner, IsRec, PR!IsRec
<1>3 \A k : DefId(k) = PR!DefId(k)
  BY <1>1, <1>2 DEF DefId, PR!DefId, IsRec, PR!IsRec, Cardinality, PR!Cardinality
<1>4 U = PR!U
  BY DEF U, PR!U, PTotal, PR!PTotal, PBefore, PR!PBefore, PBeforeF, PR!PBeforeF, P, PR!P, IsRec, PR!IsRec
<1> QED BY <1>1, <1>2, <1>3, <1>4 DEF CRow, PR!CRow, Row, PR!Row, Stream, PR!Stream,
  IsRec, PR!IsRec, Chunks, PR!Chunks

LEMMA PrefixOf == ASSUME NEW G(_), NEW d \in Nat, NEW m \in 0 .. d
  PROVE SubSeq([k \in 1 .. d |-> G(k)], 1, m) = [k \in 1 .. m |-> G(k)]
<1> DEFINE f == [k \in 1 .. d |-> G(k)]
           g == [k \in 1 .. m |-> G(k)]
<1>1 f \in Seq({G(k) : k \in 1 .. d}) OBVIOUS
<1>2 SubSeq(f, 1, m) \in Seq({G(k) : k \in 1 .. d}) /\ Len(SubSeq(f, 1, m)) = m BY <1>1
<1>3 \A j \in 1 .. m : SubSeq(f, 1, m)[j] = f[j] /\ f[j] = G(j) BY <1>1
<1>4 g \in Seq({G(k) : k \in 1 .. d}) /\ Len(g) = m OBVIOUS
<1> QED BY <1>2, <1>3, <1>4

Authored == CRows([k \in 1 .. Done |-> k])
Submitted == SubSeq(Authored, 1, NSub)
PlainInv == PR!LR!InvOf(Submitted, PR!LR!ItAt(NSub), PR!LR!WdAt(NSub), PR!LR!DnAt(NSub), CRows(dec))

LEMMA DoneNat == Done \in Nat /\ Done >= 4
<1>1 PR!Done \in Nat /\ PR!Done >= 4 BY JobCount, JobRecs, JobOnce, PR!WriterNat DEF PR!Done
<1> QED BY <1>1, SameRows

LEMMA AuthoredRows == Authored = [k \in 1 .. Done |-> CRow(k)]
BY DoneNat DEF Authored, CRows

LEMMA JoinedPrefix == ASSUME Calls \in Nat, NEW n \in 0 .. Done, TR!TOK(sub, n)
  PROVE PR!LR!InvOf(SubSeq(Authored, 1, n), PR!LR!ItAt(n), PR!LR!WdAt(n), PR!LR!DnAt(n), CRows(dec))
<1> DEFINE s == SubSeq(Authored, 1, n)
           d == CRows(dec)
           L == Len(dec)
<1>1 Authored = PR!CRows([k \in 1 .. PR!Done |-> k]) BY SameRows DEF Authored, CRows, PR!CRows
<1>2 n \in 0 .. PR!Done BY SameRows
<1>3 PR!LR!InvOf(s, PR!LR!ItAt(n), PR!LR!WdAt(n), PR!LR!DnAt(n), <<>>)
  BY <1>1, <1>2, JobCount, JobRecs, JobOnce, PR!PlainWord DEF s
<1>4 s = [k \in 1 .. n |-> CRow(k)] /\ Len(s) = n
  BY AuthoredRows, DoneNat, PrefixOf DEF s
<1>5 L <= n /\ d = SubSeq(s, 1, L)
  BY <1>4, TR!Dispatched DEF d, L, CRows
<1>6 s \in Seq(PR!LR!RowT) BY <1>3 DEF PR!LR!InvOf
<1>7 dec \in Seq(Nat) BY DEF TR!TOK, TR!ReadOK
<1>8 L \in 0 .. Len(s) BY <1>4, <1>5, <1>7 DEF L
<1>9 d \in Seq(PR!LR!RowT) /\ Len(d) = L BY <1>5, <1>6, <1>8
<1> QED BY <1>3, <1>5, <1>8, <1>9 DEF PR!LR!InvOf

THEOREM PlainJoined == ASSUME Calls \in Nat, NRoot = 2, NReg = RetNReg /\ RPair = RetRPair
  PROVE CSpec => [](PlainInv /\ Submitted = CRows(RIds(wire \o sub)))
<1>1 BP!RegHyp BY DoneNat DEF BP!RegHyp, RetNReg
<1>2 CSpec => []BP!QInv BY <1>1, PlainCore, SameSpec, BP!BoundAlways
<1>3 BP!QInv /\ TR!TOK(sub, NSub) => NSub \in 0 .. Done
  <2> SUFFICES ASSUME BP!QInv, TR!TOK(sub, NSub) PROVE NSub \in 0 .. Done OBVIOUS
  <2>1 BP!TR!TOK(sub, NSub) BY SameTOK
  <2>2 NSub <= reg /\ reg <= NReg BY <1>1, <2>1, BP!SubmittedBound
  <2>3 NSub \in Nat BY DEF TR!TOK
  <2>4 NReg = Done BY DEF RetNReg
  <2>4a reg \in Nat BY DEF BP!QInv
  <2>5 NSub <= Done BY <2>2, <2>3, <2>4, <2>4a, DoneNat
  <2> QED BY <2>3, <2>5, DoneNat
<1>4 BP!QInv /\ TR!TOK(sub, NSub) => PlainInv
  BY <1>3, JoinedPrefix DEF PlainInv, Submitted
<1>5 IdsInOrder /\ BP!QInv /\ TR!TOK(sub, NSub) => Submitted = CRows(RIds(wire \o sub))
  <2> SUFFICES ASSUME IdsInOrder, BP!QInv, TR!TOK(sub, NSub)
    PROVE Submitted = CRows(RIds(wire \o sub)) OBVIOUS
  <2>1 NSub \in 0 .. Done BY <1>3
  <2>2 Submitted = [k \in 1 .. NSub |-> CRow(k)]
    BY <2>1, AuthoredRows, DoneNat, PrefixOf DEF Submitted
  <2> QED BY <2>1, <2>2 DEF CRows, IdsInOrder
<1> QED BY <1>2, <1>4, <1>5, PlainBinding, PlainSubmittedIds, PTL
=============================================================================
