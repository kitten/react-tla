---- MODULE IdpProvenance ----
EXTENDS FlightScalarRunWake, FiniteSetTheorems, TLAPS

\* A live invariant HI of the H run in FlightScalarRunWake, for every NF and
\* Pool. It gives the three conjuncts of RootAccount!IDP (IdpClient,
\* IdpLink). Symbol IDs come from the request counter, which is one more
\* than the number of written symbols, so they are in 1 .. 3. Only the root
\* chunk is parsed, and every token of its row is a reference to a symbol
\* ID. A wire entry exists for each queued row. This module has the lemmas,
\* the initial state and the frames; IdpProducer and IdpClient the steps.
\* RootAccount extends FlightScalarRunWake and defines C, which hides the
\* caller instance C, so these modules extend FlightScalarRunWake.

\* The ASSUME of FlightScalarRunWake, which the prover cannot cite because
\* it has no name, and that Pool is finite: Cardinality bounds only a
\* finite set.
CP == /\ NF \in Nat \ {0} /\ Cardinality(Pool) <= 3 /\ IsFiniteSet(Pool)

IsSq(q) == q \in Seq(Range(q))
Syms0 == {C!B!Sym(k) : k \in Pool}
GoodRef(t) == \E i \in SymH : t = <<"$", i>>
TagSet(w, g) == {j \in DOMAIN w : w[j].tag = g}
NT(w, g) == Cardinality(TagSet(w, g))

RefTok(i) == [t |-> "ref", k |-> "sym", c |-> 0, id |-> i]
Keys(S, n) == \A k \in 1 .. n : \E e \in S : e[1] = A!Order[k]
RowGood(p) == IsSq(p) /\ \A k \in DOMAIN p : GoodRef(p[k][2])
RegOK(r) == /\ r.id = Root /\ r.obj = TRUE
            /\ \A e \in r.toks : GoodRef(e[2])
            /\ Keys(r.toks, NF)
AbsOK(r) == /\ r.id = Root
            /\ \A e \in r.toks : \E i \in SymH : e[2] = RefTok(i)
            /\ Keys(r.toks, NF)
Win == IF pc \in {"L5371", "L5373"} THEN 1 ELSE 0
Starting(g) == IF dpc = "start" /\ dlab = g THEN 1 ELSE 0
ParseS == {"P1344", "P6542", "P2672", "P2695", "P2821", "P2357", "P1237"}
CSV == {"none", "pending", "resolved", "blocked", "init"}

\* Producer: symbol IDs come from the counter, which counts the written
\* symbols, and every root token is a reference to a symbol ID.
HP ==
  /\ in \in InputsH
  /\ DOMAIN ws \subseteq Syms0 /\ \A s \in DOMAIN ws : ws[s] \in SymH
  /\ nci = 1 + Cardinality(DOMAIN ws) + Win
  /\ cpc # "sym" => pc = "idle"
  /\ cpc = "sym" => v \in Syms0
  /\ pc = "L5353" => eid = (IF v \in DOMAIN ws THEN ws[v] ELSE C!B!Undef)
  /\ pc \in {"L5357", "L5359", "L5369", "L5370", "L5371", "L5373"} => v \notin DOMAIN ws
  /\ pc \in {"L5371", "L5373", "L5374"} => sid \in SymH
  /\ pc = "ret" => GoodRef(ret)
  /\ cpc = "R3686" => GoodRef(tok)
  /\ rcur \in Nat \ {0}
  /\ cpc = "E7687" => rcur > NF
  /\ rid = Root
  /\ \A e \in rtoks : GoodRef(e[2])
  /\ Keys(rtoks, rcur - 1)
  /\ IsSq(imp) /\ \A j \in DOMAIN imp : imp[j].id \in SymH
  /\ IsSq(reg) /\ \A j \in DOMAIN reg : RegOK(reg[j])

\* Transport: each queued row has one wire entry, or is the row being
\* started.
HT ==
  /\ IsSq(wire) /\ \A j \in DOMAIN wire : wire[j].tag \in {"imp", "reg"}
  /\ IsSq(iq) /\ \A j \in DOMAIN iq : iq[j].id \in SymH
  /\ IsSq(rq) /\ \A j \in DOMAIN rq : AbsOK(rq[j])
  /\ Len(iq) = NT(wire, "imp") + Starting("imp")
  /\ Len(rq) = NT(wire, "reg") + Starting("reg")

\* Client: an import row has a symbol ID, a regular row or read the root
\* ID; only the root chunk is parsed, and its row reads symbol IDs.
HC ==
  /\ dpc # "idle" => (dlab = "imp" /\ drid \in SymH) \/ (dlab \in {"reg", "read0"} /\ drid = Root)
  /\ dpc = "wake" => dlab = "imp"
  /\ dpc \in {"D1019", "D1028"} => dlab = "reg" /\ RowGood(prow)
  /\ dpc \in ParseS => RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"}
  /\ dpc \in ParseS \ {"P1344"} => pi \in Nat \ {0}
  /\ dpc \in {"P2672", "P2695", "P2821", "P2357"} => pi \in DOMAIN prow
  /\ dpc = "P2695" => cs[prow[pi][2][2]] # "none"
  /\ cs \in [D!Ids -> CSV]
  /\ \A i \in SymH : cs[i] # "blocked"
  /\ DOMAIN crow = D!Ids /\ RowGood(crow[Root])

HI == HP /\ HT /\ HC

PV == <<in, ws, nci, pc, v, eid, sid, ret, tok, rcur, cpc, rid, rtoks, imp, reg>>
CV == <<dpc, dlab, drid, prow, own, pi, after, cs, crow>>

---- \* Lists and counts

LEMMA SymHEnum == SymH = {1, 2, 3} /\ Root = 0 /\ D!Ids = {0, 1, 2, 3}
  BY DEF SymH, D!Ids, Root, D!Root

LEMMA SqLen ==
  ASSUME NEW q, IsSq(q)
  PROVE  DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat
BY DEF IsSq

LEMMA SqFun ==
  ASSUME NEW n \in Nat, NEW S, NEW f \in [1 .. n -> S]
  PROVE  IsSq(f) /\ Len(f) = n
<1>2. f \in [1 .. n -> Range(f)] BY DEF Range
<1>. QED BY <1>2 DEF IsSq

LEMMA EmptySq == IsSq(<<>>) /\ Len(<<>>) = 0
BY DEF IsSq, Range

LEMMA AppendSq ==
  ASSUME NEW q, IsSq(q), NEW x
  PROVE  /\ IsSq(Append(q, x))
         /\ Len(Append(q, x)) = Len(q) + 1
         /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
         /\ Append(q, x)[Len(q) + 1] = x
         /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
<1>1. q \in Seq(Range(q) \cup {x}) BY DEF IsSq
<1>2. /\ Len(Append(q, x)) = Len(q) + 1 /\ Len(q) \in Nat
      /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x
      /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  BY <1>1
<1>3. Append(q, x) \in [1 .. Len(q) + 1 -> Range(q) \cup {x}] BY <1>1
<1>. QED BY <1>2, <1>3, SqFun

LEMMA TailSq ==
  ASSUME NEW q, IsSq(q), q # <<>>
  PROVE  /\ IsSq(Tail(q))
         /\ Len(q) \in Nat \ {0}
         /\ Len(Tail(q)) = Len(q) - 1
         /\ DOMAIN Tail(q) = 1 .. Len(q) - 1
         /\ \A j \in 1 .. Len(q) - 1 : Tail(q)[j] = q[j + 1]
         /\ Head(q) = q[1]
<1>1. q \in Seq(Range(q)) BY DEF IsSq
<1>2. Len(q) \in Nat \ {0} BY <1>1
<1>3. /\ Len(Tail(q)) = Len(q) - 1
      /\ DOMAIN Tail(q) = 1 .. Len(q) - 1
      /\ \A j \in 1 .. Len(q) - 1 : Tail(q)[j] = q[j + 1]
      /\ Head(q) = q[1]
  BY <1>1, <1>2
<1>4. Tail(q) \in [1 .. Len(q) - 1 -> Range(q)] BY <1>1, <1>2
<1>. QED BY <1>2, <1>3, <1>4, SqFun

LEMMA TagFinite ==
  ASSUME NEW w, IsSq(w), NEW g
  PROVE  IsFiniteSet(TagSet(w, g)) /\ NT(w, g) \in Nat
<1>1. TagSet(w, g) \subseteq 1 .. Len(w) BY SqLen DEF TagSet
<1>2. IsFiniteSet(1 .. Len(w)) BY SqLen, FS_Interval
<1>. QED BY <1>1, <1>2, FS_Subset, FS_CardinalityType DEF NT

LEMMA TagAppend ==
  ASSUME NEW w, IsSq(w), NEW x, NEW g
  PROVE  NT(Append(w, x), g) = NT(w, g) + (IF x.tag = g THEN 1 ELSE 0)
<1>1. /\ DOMAIN Append(w, x) = 1 .. Len(w) + 1
      /\ Append(w, x)[Len(w) + 1] = x
      /\ \A j \in 1 .. Len(w) : Append(w, x)[j] = w[j]
      /\ DOMAIN w = 1 .. Len(w) /\ Len(w) \in Nat
  BY AppendSq, SqLen
<1>2. Len(w) + 1 \notin TagSet(w, g) BY <1>1 DEF TagSet
<1>3. IsFiniteSet(TagSet(w, g)) /\ NT(w, g) \in Nat BY TagFinite
<1>4. CASE x.tag = g
  <2>1. TagSet(Append(w, x), g) = TagSet(w, g) \cup {Len(w) + 1} BY <1>1, <1>4 DEF TagSet
  <2>. QED BY <2>1, <1>2, <1>3, <1>4, FS_AddElement DEF NT
<1>5. CASE x.tag # g
  <2>1. TagSet(Append(w, x), g) = TagSet(w, g) BY <1>1, <1>5 DEF TagSet
  <2>. QED BY <2>1, <1>3, <1>5 DEF NT
<1>. QED BY <1>4, <1>5

LEMMA ShiftCard ==
  ASSUME NEW S, IsFiniteSet(S), NEW d
  PROVE  /\ IsFiniteSet({j + d : j \in S})
         /\ Cardinality({j + d : j \in S}) <= Cardinality(S)
<1> DEFINE Op(j) == j + d
<1>1. /\ IsFiniteSet({Op(j) : j \in S})
      /\ Cardinality({Op(j) : j \in S}) <= Cardinality(S)
  BY FS_Image, Isa
<1>. QED BY <1>1

LEMMA TagTail ==
  ASSUME NEW w, IsSq(w), w # <<>>, NEW g
  PROVE  /\ NT(w, g) = NT(Tail(w), g) + (IF Head(w).tag = g THEN 1 ELSE 0)
         /\ NT(Tail(w), g) \in Nat
<1>1. /\ IsSq(Tail(w)) /\ Len(w) \in Nat \ {0}
      /\ DOMAIN Tail(w) = 1 .. Len(w) - 1
      /\ \A j \in 1 .. Len(w) - 1 : Tail(w)[j] = w[j + 1]
      /\ Head(w) = w[1] /\ DOMAIN w = 1 .. Len(w)
  BY TailSq, SqLen
<1>2. IsFiniteSet(TagSet(w, g)) /\ NT(w, g) \in Nat BY TagFinite
<1>3. IsFiniteSet(TagSet(Tail(w), g)) /\ NT(Tail(w), g) \in Nat BY <1>1, TagFinite
<1> DEFINE Sx == TagSet(w, g) \ {1}
           Tx == TagSet(Tail(w), g)
<1>a. Sx = {j \in 2 .. Len(w) : w[j].tag = g} BY <1>1 DEF TagSet
<1>b. Tx = {j \in 1 .. Len(w) - 1 : w[j + 1].tag = g} BY <1>1 DEF TagSet
<1>c. ASSUME NEW j \in Tx PROVE j + 1 \in Sx /\ j \in Int BY <1>a, <1>b, <1>1
<1>d. ASSUME NEW i \in Sx PROVE i - 1 \in Tx /\ i \in Int BY <1>a, <1>b, <1>1
<1>4. Tx = {j - 1 : j \in Sx}
  <2>1. ASSUME NEW j \in Tx PROVE \E i \in Sx : j = i - 1
    <3>1. j + 1 \in Sx /\ j \in Int BY <1>c
    <3>2. j = (j + 1) - 1 BY <3>1
    <3>. QED BY <3>1, <3>2
  <2>2. ASSUME NEW i \in Sx PROVE i - 1 \in Tx BY <1>d
  <2>. QED BY <2>1, <2>2
<1>5. Sx = {j + 1 : j \in Tx}
  <2>1. ASSUME NEW i \in Sx PROVE \E j \in Tx : i = j + 1
    <3>1. i - 1 \in Tx /\ i \in Int BY <1>d
    <3>2. i = (i - 1) + 1 BY <3>1
    <3>. QED BY <3>1, <3>2
  <2>2. ASSUME NEW j \in Tx PROVE j + 1 \in Sx BY <1>c
  <2>. QED BY <2>1, <2>2
<1>6. IsFiniteSet(Sx) /\ Cardinality(Sx) = NT(w, g) - (IF 1 \in TagSet(w, g) THEN 1 ELSE 0)
  BY <1>2, FS_RemoveElement DEF NT
<1>7. Cardinality(Tx) <= Cardinality(Sx)
  <2>0. Sx \subseteq Int BY <1>a
  <2>1. {j - 1 : j \in Sx} = {j + (-1) : j \in Sx} BY <2>0
  <2>2. Cardinality({j + (-1) : j \in Sx}) <= Cardinality(Sx) BY <1>6, ShiftCard, Zenon
  <2>. QED BY <2>1, <2>2, <1>4
<1>8. Cardinality(Sx) <= Cardinality(Tx)
  <2>2. Cardinality({j + 1 : j \in Tx}) <= Cardinality(Tx) BY <1>3, ShiftCard, Zenon
  <2>. QED BY <2>2, <1>5
<1>9. (1 \in TagSet(w, g)) = (Head(w).tag = g) BY <1>1 DEF TagSet
<1>10. Cardinality(Tx) = Cardinality(Sx) BY <1>3, <1>6, <1>7, <1>8, FS_CardinalityType DEF NT
<1>11. NT(Tail(w), g) = NT(w, g) - (IF 1 \in TagSet(w, g) THEN 1 ELSE 0) BY <1>6, <1>10 DEF NT
<1>. QED BY <1>2, <1>3, <1>9, <1>11

\* The symbol counter bound.
LEMMA SymsBound ==
  ASSUME CP, NEW X, X \subseteq Syms0
  PROVE  IsFiniteSet(X) /\ Cardinality(X) <= 3 /\ Cardinality(X) \in Nat
<1>0. IsFiniteSet(Pool) /\ Cardinality(Pool) <= 3 BY DEF CP
<1>1. IsFiniteSet(Syms0) /\ Cardinality(Syms0) <= Cardinality(Pool)
  <2>. DEFINE Op(k) == C!B!Sym(k)
  <2>1. Syms0 = {Op(k) : k \in Pool} BY DEF Syms0
  <2>2. IsFiniteSet({Op(k) : k \in Pool}) /\ Cardinality({Op(k) : k \in Pool}) <= Cardinality(Pool)
    BY <1>0, FS_Image, Isa
  <2>. QED BY <2>1, <2>2
<1>2. IsFiniteSet(X) /\ Cardinality(X) <= Cardinality(Syms0) BY <1>1, FS_Subset
<1>3. Cardinality(X) \in Nat BY <1>2, FS_CardinalityType
<1>4. Cardinality(Syms0) \in Nat BY <1>1, FS_CardinalityType
<1>5. Cardinality(Pool) \in Nat BY <1>0, FS_CardinalityType
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5
---- \* Rows

LEMMA OrderEq == C!A!Order = A!Order
BY DEF C!A!Order, A!Order

LEMMA AbsRowOK ==
  ASSUME NEW r, RegOK(r)
  PROVE  AbsOK(C!AbsRow(r))
<1>1. C!AbsRow(r).id = r.id /\ C!AbsRow(r).toks = C!AbsToks(r.toks)
  BY DEF RegOK, C!AbsRow, C!A!Row
<1>2. ASSUME NEW e \in r.toks PROVE \E i \in SymH : C!AbsTok(e[2]) = RefTok(i)
  <2>1. ASSUME NEW i \in SymH, e[2] = <<"$", i>> PROVE C!AbsTok(e[2]) = RefTok(i)
    BY <2>1 DEF C!AbsTok, C!B!AbsTok, C!B!A!Tok, RefTok
  <2>. QED BY <2>1 DEF RegOK, GoodRef
<1>3. ASSUME NEW e \in C!AbsToks(r.toks) PROVE \E i \in SymH : e[2] = RefTok(i)
  BY <1>2 DEF C!AbsToks
<1>4. Keys(C!AbsToks(r.toks), NF)
  <2>1. ASSUME NEW k \in 1 .. NF PROVE \E e \in C!AbsToks(r.toks) : e[1] = A!Order[k]
    <3>1. ASSUME NEW e \in r.toks, e[1] = A!Order[k]
          PROVE  \E x \in C!AbsToks(r.toks) : x[1] = A!Order[k]
      <4>1. <<e[1], C!AbsTok(e[2])>> \in C!AbsToks(r.toks) BY DEF C!AbsToks
      <4>. QED BY <3>1, <4>1
    <3>. QED BY <3>1 DEF RegOK, Keys
  <2>. QED BY <2>1 DEF Keys
<1>. QED BY <1>1, <1>3, <1>4 DEF AbsOK, RegOK

LEMMA EncRowOK ==
  ASSUME CP, NEW r, AbsOK(r)
  PROVE  RowGood(EncRowH(r))
<1>1. EncRowH(r) \in [1 .. NF -> Range(EncRowH(r))] BY DEF EncRowH, Range
<1>2. IsSq(EncRowH(r)) /\ DOMAIN EncRowH(r) = 1 .. NF BY <1>1, SqFun DEF CP
<1>3. ASSUME NEW k \in 1 .. NF PROVE GoodRef(EncRowH(r)[k][2])
  <2>1. \E e \in r.toks : e[1] = A!Order[k] BY DEF AbsOK, Keys
  <2> DEFINE ch == CHOOSE e \in r.toks : e[1] = A!Order[k]
  <2>2. ch \in r.toks /\ ch[1] = A!Order[k] BY <2>1
  <2>3. \E i \in SymH : ch[2] = RefTok(i) BY <2>2 DEF AbsOK
  <2>4. ASSUME NEW i \in SymH, ch[2] = RefTok(i) PROVE GoodRef(EncRowH(r)[k][2])
    <3>4. D!TokAt(r, A!Order[k]) = RefTok(i) BY <2>4 DEF D!TokAt
    <3>5. D!Enc(RefTok(i)) = <<"$", i>> BY DEF D!Enc, RefTok, D!Ref, D!Txt, D!JNull, D!PRef
    <3>6. EncRowH(r)[k][2] = D!Enc(D!TokAt(r, A!Order[k])) BY DEF EncRowH
    <3>. QED BY <3>4, <3>5, <3>6 DEF GoodRef
  <2>. QED BY <2>3, <2>4
<1>. QED BY <1>2, <1>3 DEF RowGood

---- \* Initial state

THEOREM HInit == Init => HI
<1>. SUFFICES ASSUME Init PROVE HI OBVIOUS
<1>1. /\ ws = C!NoMap /\ nci = 1 /\ pc = "idle" /\ cpc = "idle" /\ rcur = 1 /\ rtoks = {}
      /\ rid = 0 /\ imp = <<>> /\ reg = <<>> /\ in \in InputsH
      /\ wire = <<>> /\ iq = <<>> /\ rq = <<>> /\ dpc = "idle" /\ dlab = "none"
      /\ cs = [i \in D!Ids |-> "none"] /\ crow = [i \in D!Ids |-> <<>>]
  BY DEF Init
<1>2. DOMAIN ws = {} BY <1>1 DEF C!NoMap
<1>3. HP BY <1>1, <1>2, EmptySq, FS_EmptySet, SymHEnum DEF HP, Win, Keys
<1>4. TagSet(<<>>, "imp") = {} /\ TagSet(<<>>, "reg") = {} BY DEF TagSet
<1>5. HT BY <1>1, <1>4, EmptySq, FS_EmptySet DEF HT, NT, Starting
<1>6. HC BY <1>1, EmptySq, SymHEnum DEF HC, ParseS, CSV, RowGood
<1>. QED BY <1>3, <1>5, <1>6 DEF HI

---- \* Frames

LEMMA HPFrame == HP /\ UNCHANGED PV => HP'
<1>. SUFFICES ASSUME HP, UNCHANGED PV PROVE HP' OBVIOUS
<1>1. /\ in' = in /\ ws' = ws /\ nci' = nci /\ pc' = pc /\ v' = v /\ eid' = eid /\ sid' = sid
      /\ ret' = ret /\ tok' = tok /\ rcur' = rcur /\ cpc' = cpc /\ rid' = rid /\ rtoks' = rtoks
      /\ imp' = imp /\ reg' = reg
  BY DEF PV
<1>. QED BY <1>1 DEF HP, Win, Keys, RegOK, GoodRef, IsSq, Range

LEMMA HCFrame == HC /\ UNCHANGED CV => HC'
<1>. SUFFICES ASSUME HC, UNCHANGED CV PROVE HC' OBVIOUS
<1>1. /\ dpc' = dpc /\ dlab' = dlab /\ drid' = drid /\ prow' = prow /\ own' = own /\ pi' = pi
      /\ after' = after /\ cs' = cs /\ crow' = crow
  BY DEF CV
<1>. QED BY <1>1 DEF HC, RowGood, GoodRef, IsSq, Range

LEMMA HTKeep ==
  ASSUME HT, UNCHANGED <<wire, iq, rq>>,
         Starting("imp")' = Starting("imp"), Starting("reg")' = Starting("reg")
  PROVE  HT'
<1>1. wire' = wire /\ iq' = iq /\ rq' = rq OBVIOUS
<1>2. NT(wire, "imp")' = NT(wire, "imp") /\ NT(wire, "reg")' = NT(wire, "reg") BY <1>1, Zenon DEF NT, TagSet
<1>. QED BY <1>1, <1>2 DEF HT, IsSq, Range, AbsOK, Keys, RefTok

LEMMA HIFrame == HI /\ UNCHANGED <<PV, CV, wire, iq, rq>> => HI'
<1>. SUFFICES ASSUME HI, UNCHANGED <<PV, CV, wire, iq, rq>> PROVE HI' OBVIOUS
<1>1. HP' BY HPFrame DEF HI
<1>2. HC' BY HCFrame DEF HI
<1>3. Starting("imp")' = Starting("imp") /\ Starting("reg")' = Starting("reg") BY DEF CV, Starting
<1>4. HT' BY <1>3, HTKeep DEF HI
<1>. QED BY <1>1, <1>2, <1>4 DEF HI
====
