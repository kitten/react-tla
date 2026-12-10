---- MODULE RootAccount ----
EXTENDS FlightScalarRunWake, FiniteSetTheorems, TLAPS

\* Run-level root count of one live H run (LLP 0173 B9). Listed is the
\* number of root references on the wait lists of all chunks. Outside a
\* wake the root count is Listed. In a wake of chunk drid the outside count
\* oext[Root] is the root references on the other lists, so it is derived
\* from the run, not assumed. IDP is the ID-domain premise: the woken
\* chunk is a symbol ID, each parsed reference names an ID of D!Ids, and
\* the chunk that P2695 reads is not blocked (its CASE has no OTHER arm).

PosR(q) == {j \in DOMAIN q : q[j].h = Root}
RootCount(q) == Cardinality(PosR(q))
ListedOf(r) == RootCount(r[0]) + RootCount(r[1]) + RootCount(r[2]) + RootCount(r[3])
Listed == ListedOf(refs)
LR(i) == RootCount(refs[i])
Rest(q, k) == {j \in PosR(q) : j >= k}
Nx == CASE rpc \in {"L1019", "L1028", "L1034", "L1040"} -> 1
        [] rpc \in {"L729", "L2215", "L2226", "L2273", "done"} -> ri
        [] OTHER -> ri + 1
Parse == {"P6542", "P2672", "P2695", "P2821", "P2357", "P1237"}
Pcs == {"L1019", "L1028", "L1034", "L1040", "L729", "L2215", "L2226",
        "L2273", "L2045", "L2016", "done"}
LElems(q) == {q[j] : j \in DOMAIN q}
IsList(q) == q \in Seq(LElems(q))

WakeInv ==
  /\ drid \in D!Ids \ {Root}
  /\ wl = refs[drid]
  /\ rpc \in Pcs /\ ri \in Int
  /\ rpc \in {"L1019", "L1028", "L1034", "L1040"} => ri = 0
  /\ rpc \in {"L2215", "L2226", "L2273", "L2045", "L2016"} => ri \in 1 .. Len(wl)
  /\ rpc = "L729" => ri \in 1 .. Len(wl) + 1
  /\ rpc = "done" => ri > Len(wl) \/ Len(wl) = 0
  /\ oext[Root] = Listed - LR(drid)
  /\ hdeps[Root] = oext[Root] + Cardinality(Rest(wl, Nx))
  /\ rpc = "L2016" /\ wl[ri].h = Root => hdeps[Root] = 0
  /\ wost[Root] = "init" => oext[Root] = 0
  /\ DOMAIN wost = D!Ids

RA ==
  /\ DOMAIN refs = D!Ids /\ \A i \in D!Ids : IsList(refs[i])
  /\ DOMAIN hdeps = D!Ids /\ hdeps[Root] \in Int
  /\ DOMAIN cs = D!Ids
  /\ dpc # "wake" => hdeps[Root] = Listed
  /\ cs[Root] # "blocked" => Listed = 0
  /\ dpc \in Parse /\ own = Root /\ ~hcur => hdeps[Root] = 0
  /\ dpc \in Parse /\ own = Root => cs[Root] = "blocked"
  /\ dpc = "P1344" /\ own = Root => cs[Root] = "resolved"
  /\ dpc = "D1028" /\ drid = Root => cs[Root] = "pending"
  /\ dpc \in Parse \cup {"P1344"} => after \in {"D1040", "T370"}
  /\ dpc = "wake" => WakeInv

IDP ==
  /\ dpc = "start" /\ dlab = "imp" => drid \in D!Ids \ {Root}
  /\ dpc = "P2357" => prow[pi][2][2] \in D!Ids
  /\ dpc = "P2695" => cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}

RV == <<dpc, drid, refs, hdeps, cs, own, hcur, after, wl, oext, rpc, ri, wost>>

---- \* Lists and counts

LEMMA IdsEnum == D!Ids = {0, 1, 2, 3} /\ Root = 0
  BY DEF D!Ids, Root, D!Root

LEMMA ListLen ==
  ASSUME NEW q, IsList(q)
  PROVE  DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat
BY DEF IsList

LEMMA RestFinite ==
  ASSUME NEW q, IsList(q), NEW k \in Int
  PROVE  IsFiniteSet(Rest(q, k)) /\ Cardinality(Rest(q, k)) \in Nat
<1>1. Rest(q, k) \subseteq 1 .. Len(q) BY ListLen DEF Rest, PosR
<1>2. IsFiniteSet(1 .. Len(q)) BY ListLen, FS_Interval
<1>3. IsFiniteSet(Rest(q, k)) BY <1>1, <1>2, FS_Subset
<1>. QED BY <1>3, FS_CardinalityType

LEMMA RestOne ==
  ASSUME NEW q, IsList(q)
  PROVE  Rest(q, 1) = PosR(q)
BY ListLen DEF Rest, PosR

LEMMA CNat ==
  ASSUME NEW q, IsList(q)
  PROVE  IsFiniteSet(PosR(q)) /\ RootCount(q) \in Nat
BY RestOne, RestFinite DEF RootCount

LEMMA RestStep ==
  ASSUME NEW q, IsList(q), NEW k \in 1 .. Len(q)
  PROVE  Cardinality(Rest(q, k)) = (IF q[k].h = Root THEN 1 ELSE 0) + Cardinality(Rest(q, k + 1))
<1>1. IsFiniteSet(Rest(q, k + 1)) /\ Cardinality(Rest(q, k + 1)) \in Nat BY RestFinite, ListLen
<1>2. k \notin Rest(q, k + 1) BY DEF Rest
<1>3. CASE q[k].h = Root
  <2>1. Rest(q, k) = Rest(q, k + 1) \cup {k} BY <1>3, ListLen DEF Rest, PosR
  <2>. QED BY <2>1, <1>1, <1>2, <1>3, FS_AddElement
<1>4. CASE q[k].h # Root
  <2>1. Rest(q, k) = Rest(q, k + 1) BY <1>4, ListLen DEF Rest, PosR
  <2>. QED BY <2>1, <1>1, <1>4
<1>. QED BY <1>3, <1>4

LEMMA RestEmpty ==
  ASSUME NEW q, IsList(q), NEW k \in Int, k > Len(q) \/ Len(q) = 0
  PROVE  Cardinality(Rest(q, k)) = 0
<1>1. Rest(q, k) = {} BY ListLen DEF Rest, PosR
<1>. QED BY <1>1, FS_EmptySet

LEMMA EmptyList == IsList(<<>>) /\ RootCount(<<>>) = 0
<1>1. IsList(<<>>) BY DEF IsList, LElems
<1>2. PosR(<<>>) = {} BY DEF PosR
<1>. QED BY <1>1, <1>2, FS_EmptySet DEF RootCount

LEMMA AppendList ==
  ASSUME NEW q, IsList(q), NEW x
  PROVE  /\ IsList(Append(q, x))
         /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
         /\ Append(q, x)[Len(q) + 1] = x
         /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
<1>1. q \in Seq(LElems(q) \cup {x}) BY DEF IsList
<1>2. Append(q, x) \in Seq(LElems(q) \cup {x}) BY <1>1
<1>0. Len(q) \in Nat BY <1>1
<1>4. DOMAIN Append(q, x) = 1 .. Len(q) + 1 /\ DOMAIN q = 1 .. Len(q) BY <1>1
<1>5. \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j] BY <1>1
<1>6. Append(q, x)[Len(q) + 1] = x BY <1>1
<1>3. LElems(Append(q, x)) = LElems(q) \cup {x}
  <2>4. ASSUME NEW j \in 1 .. Len(q) + 1 PROVE Append(q, x)[j] \in LElems(q) \cup {x}
    <3>1. CASE j <= Len(q) BY <3>1, <1>0, <1>4, <1>5 DEF LElems
    <3>2. CASE j = Len(q) + 1 BY <3>2, <1>6
    <3>. QED BY <3>1, <3>2, <1>0
  <2>5. LElems(Append(q, x)) \subseteq LElems(q) \cup {x} BY <1>4, <2>4 DEF LElems
  <2>6. ASSUME NEW j \in 1 .. Len(q) PROVE q[j] \in LElems(Append(q, x))
    BY <1>0, <1>4, <1>5 DEF LElems
  <2>7. x \in LElems(Append(q, x)) BY <1>0, <1>4, <1>6 DEF LElems
  <2>8. LElems(q) \cup {x} \subseteq LElems(Append(q, x)) BY <1>4, <2>6, <2>7 DEF LElems
  <2>. QED BY <2>5, <2>8
<1>. QED BY <1>2, <1>3, <1>4, <1>5, <1>6 DEF IsList

LEMMA AppendC ==
  ASSUME NEW q, IsList(q), NEW x
  PROVE  /\ IsList(Append(q, x))
         /\ RootCount(Append(q, x)) = RootCount(q) + (IF x.h = Root THEN 1 ELSE 0)
<1>3. IsList(Append(q, x)) BY AppendList
<1>4. IsFiniteSet(PosR(q)) /\ RootCount(q) \in Nat BY CNat
<1>5. Len(q) + 1 \notin PosR(q) BY ListLen DEF PosR
<1>8. /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x
      /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  BY AppendList
<1>6. CASE x.h = Root
  <2>1. PosR(Append(q, x)) = PosR(q) \cup {Len(q) + 1} BY <1>6, <1>8, ListLen DEF PosR
  <2>. QED BY <2>1, <1>3, <1>4, <1>5, <1>6, FS_AddElement DEF RootCount
<1>7. CASE x.h # Root
  <2>1. PosR(Append(q, x)) = PosR(q) BY <1>7, <1>8, ListLen DEF PosR
  <2>. QED BY <2>1, <1>3, <1>4, <1>7 DEF RootCount
<1>. QED BY <1>6, <1>7

\* An update that keeps the blocked status of the updated entry keeps it
\* everywhere.
LEMMA ExKeep ==
  ASSUME NEW f, NEW x, NEW v, NEW r \in DOMAIN f,
         x \in DOMAIN f => ((v = "blocked") = (f[x] = "blocked"))
  PROVE  /\ DOMAIN [f EXCEPT ![x] = v] = DOMAIN f
         /\ ([f EXCEPT ![x] = v][r] = "blocked") = (f[r] = "blocked")
OBVIOUS

LEMMA ListedUpd ==
  ASSUME NEW r, DOMAIN r = D!Ids, \A i \in D!Ids : RootCount(r[i]) \in Nat,
         NEW i0 \in D!Ids, NEW v, RootCount(v) \in Nat
  PROVE  /\ ListedOf([r EXCEPT ![i0] = v]) = ListedOf(r) - RootCount(r[i0]) + RootCount(v)
         /\ \A i \in D!Ids : RootCount([r EXCEPT ![i0] = v][i]) \in Nat
<1>. USE IdsEnum
<1>1. CASE i0 = 0 BY <1>1 DEF ListedOf
<1>2. CASE i0 = 1 BY <1>2 DEF ListedOf
<1>3. CASE i0 = 2 BY <1>3 DEF ListedOf
<1>4. CASE i0 = 3 BY <1>4 DEF ListedOf
<1>. QED BY <1>1, <1>2, <1>3, <1>4

\* The count of the other lists is a natural number.
LEMMA OthersNat ==
  ASSUME NEW r, \A i \in D!Ids : RootCount(r[i]) \in Nat, NEW d \in D!Ids
  PROVE  /\ ListedOf(r) - RootCount(r[d]) \in Nat
         /\ ListedOf(r) \in Nat
         /\ RootCount(r[d]) <= ListedOf(r)
BY IdsEnum DEF ListedOf

LEMMA CRefs ==
  ASSUME RA
  PROVE  /\ \A i \in D!Ids : RootCount(refs[i]) \in Nat
         /\ Listed \in Nat
<1>1. \A i \in D!Ids : RootCount(refs[i]) \in Nat BY CNat DEF RA
<1>. QED BY <1>1, IdsEnum, OthersNat DEF Listed

---- \* Initial state

THEOREM RAInit == Init => RA
<1>. SUFFICES ASSUME Init PROVE RA OBVIOUS
<1>1. refs = [i \in D!Ids |-> <<>>] /\ hdeps = [i \in D!Ids |-> 0]
      /\ cs = [i \in D!Ids |-> "none"] /\ dpc = "idle"
  BY DEF Init
<1>2. Listed = 0 BY <1>1, EmptyList, IdsEnum DEF Listed, ListedOf
<1>3. Root \in D!Ids BY IdsEnum
<1>. QED BY <1>1, <1>2, <1>3, EmptyList DEF RA, Parse

---- \* Steps that leave the accounting variables

LEMMA Frame == RA /\ UNCHANGED RV => RA'
<1>. SUFFICES ASSUME RA, UNCHANGED RV PROVE RA' OBVIOUS
<1>1. /\ dpc' = dpc /\ drid' = drid /\ refs' = refs /\ hdeps' = hdeps /\ cs' = cs
      /\ own' = own /\ hcur' = hcur /\ after' = after /\ wl' = wl /\ oext' = oext
      /\ rpc' = rpc /\ ri' = ri /\ wost' = wost
  BY DEF RV
<1>2. Listed' = Listed /\ LR(drid)' = LR(drid) BY <1>1 DEF Listed, ListedOf, LR, RootCount, PosR
<1>3. Cardinality(Rest(wl, Nx))' = Cardinality(Rest(wl, Nx)) BY <1>1 DEF Rest, Nx, PosR
<1>4. WakeInv' = WakeInv BY <1>1, <1>2, <1>3 DEF WakeInv
<1>. QED BY <1>1, <1>2, <1>4 DEF RA

LEMMA ProducerFrame == Producer => UNCHANGED RV
<1>. SUFFICES ASSUME Producer PROVE UNCHANGED RV OBVIOUS
<1>1. CASE Sched BY <1>1 DEF Sched, clientV, dstate, dlocals, dwake, RV
<1>2. CASE BeginWalk BY <1>2 DEF BeginWalk, Begin, clientV, dstate, dlocals, dwake, RV
<1>3. CASE CallerStep BY <1>3 DEF CallerStep, clientV, dstate, dlocals, dwake, RV
<1>4. CASE EndWalk BY <1>4 DEF EndWalk, clientV, dstate, dlocals, dwake, RV
<1>5. CASE FlushImp BY <1>5 DEF FlushImp, dstate, dlocals, dwake, RV
<1>6. CASE FlushReg BY <1>6 DEF FlushReg, dstate, dlocals, dwake, RV
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF Producer

\* A step that starts or ends a client row and changes no count.
LEMMA EdgeStep ==
  ASSUME RA, dpc \in {"idle", "ret"}, dpc' \in {"idle", "start"},
         UNCHANGED <<refs, hdeps, cs>>
  PROVE  RA'
<1>0. refs' = refs /\ hdeps' = hdeps /\ cs' = cs OBVIOUS
<1>1. Listed' = Listed BY <1>0 DEF Listed, ListedOf, RootCount, PosR
<1>2. dpc' \notin Parse \cup {"P1344", "D1028", "wake"} BY DEF Parse
<1>3. /\ DOMAIN refs' = D!Ids /\ \A i \in D!Ids : IsList(refs'[i])
      /\ DOMAIN hdeps' = D!Ids /\ hdeps'[Root] \in Int /\ DOMAIN cs' = D!Ids
      /\ (cs'[Root] # "blocked" => Listed' = 0)
  BY <1>0, <1>1 DEF RA
<1>4. hdeps'[Root] = Listed' BY <1>0, <1>1 DEF RA
<1>. QED BY <1>2, <1>3, <1>4 DEF RA

---- \* The wake

LEMMA WakeKeep ==
  ASSUME RA, dpc = "wake", D!WakeStep
  PROVE  RA'
<1>. USE DEF RA
<1>0. WakeInv BY DEF RA
<1>u. /\ UNCHANGED <<dpc, cs, refs, drid, own, hcur, after, wl, oext>>
      /\ DOMAIN hdeps' = DOMAIN hdeps
  <2>1. UNCHANGED <<dlab, dpc, fe, cs, crow, cval, obj, refs, fn, iq, rq, drid, own, prow, cap, pi, pv,
                    hcur, after, da0>>
    BY DEF D!WakeStep, D!locals
  <2>2. UNCHANGED <<wl, oext>> /\ DOMAIN hdeps' = DOMAIN hdeps /\ DOMAIN wost' = DOMAIN wost
    BY DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034, D!R!L1040, D!R!L729, D!R!L2215,
           D!R!L2226, D!R!L2273, D!R!L2045, D!R!L2016, D!R!Fixed, D!R!Own
  <2>. QED BY <2>1, <2>2
<1>u2. DOMAIN wost' = D!Ids
  <2>1. DOMAIN wost' = DOMAIN wost
    BY DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034, D!R!L1040, D!R!L729, D!R!L2215,
           D!R!L2226, D!R!L2273, D!R!L2045, D!R!L2016, D!R!Fixed, D!R!Own
  <2>. QED BY <2>1, <1>0 DEF WakeInv
<1>1. /\ \A i \in D!Ids : RootCount(refs[i]) \in Nat /\ Listed \in Nat
      /\ IsList(wl) /\ Len(wl) \in Nat /\ DOMAIN wl = 1 .. Len(wl)
      /\ LR(drid) \in Nat /\ oext[Root] \in Nat
  <2>1. \A i \in D!Ids : RootCount(refs[i]) \in Nat /\ Listed \in Nat BY CRefs
  <2>2. IsList(wl) BY <1>0 DEF WakeInv
  <2>3. Listed - LR(drid) \in Nat BY <2>1, <1>0, OthersNat DEF WakeInv, Listed, LR
  <2>. QED BY <2>1, <2>2, <2>3, ListLen, <1>0 DEF WakeInv, LR
<1>2. Listed' = Listed /\ LR(drid)' = LR(drid)
  BY <1>u DEF Listed, ListedOf, LR, RootCount, PosR
\* The unchanged clauses, in the post state.
<1>3. /\ DOMAIN refs' = D!Ids /\ \A i \in D!Ids : IsList(refs'[i])
      /\ DOMAIN hdeps' = D!Ids /\ DOMAIN cs' = D!Ids
      /\ (cs'[Root] # "blocked" => Listed' = 0)
      /\ dpc' = "wake" /\ dpc' \notin Parse \cup {"P1344", "D1028"}
  BY <1>u, <1>2 DEF Parse
<1>4. /\ drid' \in D!Ids \ {Root} /\ wl' = refs'[drid']
      /\ oext'[Root] = Listed' - LR(drid)'
  BY <1>u, <1>2, <1>0 DEF WakeInv
\* The count and the statement clauses, per live wake statement.
<1>5. /\ rpc' \in Pcs /\ ri' \in Int
      /\ rpc' \in {"L1019", "L1028", "L1034", "L1040"} => ri' = 0
      /\ rpc' \in {"L2215", "L2226", "L2273", "L2045", "L2016"} => ri' \in 1 .. Len(wl')
      /\ rpc' = "L729" => ri' \in 1 .. Len(wl') + 1
      /\ rpc' = "done" => ri' > Len(wl') \/ Len(wl') = 0
      /\ hdeps'[Root] \in Int
      /\ hdeps'[Root] = oext'[Root] + Cardinality(Rest(wl', Nx'))
      /\ rpc' = "L2016" /\ wl'[ri'].h = Root => hdeps'[Root] = 0
      /\ wost'[Root] = "init" => oext'[Root] = 0
  <2>. USE <1>0, <1>1 DEF WakeInv, Pcs
  <2>h. hdeps[Root] = oext[Root] + Cardinality(Rest(wl, Nx)) BY DEF WakeInv
  <2>0. \/ D!R!L1019 \/ D!R!L1028 \/ D!R!L1034 \/ D!R!L1040 \/ D!R!L729
        \/ D!R!L2215 \/ D!R!L2226 \/ D!R!L2273 \/ D!R!L2045 \/ D!R!L2016
    BY DEF D!WakeStep
  <2>1. CASE D!R!L1019 BY <2>1, <2>h, <1>u DEF D!R!L1019, D!R!Fixed, D!R!Own, Nx
  <2>2. CASE D!R!L1028 BY <2>2, <2>h, <1>u DEF D!R!L1028, D!R!Fixed, D!R!Own, Nx
  <2>3. CASE D!R!L1034
    <3>1. CASE Len(wl) = 0
      <4>1. rpc' = "done" /\ ri' = 0 /\ ri = 0 BY <2>3, <3>1 DEF D!R!L1034
      <4>2. Cardinality(Rest(wl, 1)) = 0 /\ Cardinality(Rest(wl, 0)) = 0 BY <3>1, RestEmpty
      <4>. QED BY <2>3, <3>1, <4>1, <4>2, <2>h, <1>u DEF D!R!L1034, D!R!Fixed, D!R!Own, Nx
    <3>2. CASE Len(wl) # 0
      BY <2>3, <3>2, <2>h, <1>u DEF D!R!L1034, D!R!Fixed, D!R!Own, Nx
    <3>. QED BY <3>1, <3>2
  <2>4. CASE D!R!L1040 BY <2>4, <2>h, <1>u DEF D!R!L1040, D!R!Fixed, D!R!Own, Nx
  <2>5. CASE D!R!L729
    <3>1. CASE ri <= Len(wl) BY <2>5, <3>1, <2>h, <1>u DEF D!R!L729, D!R!Fixed, D!R!Own, Nx
    <3>2. CASE ~(ri <= Len(wl)) BY <2>5, <3>2, <2>h, <1>u DEF D!R!L729, D!R!Fixed, D!R!Own, Nx
    <3>. QED BY <3>1, <3>2
  <2>6. CASE D!R!L2215 BY <2>6, <2>h, <1>u DEF D!R!L2215, D!R!Fixed, D!R!Own, Nx
  <2>7. CASE D!R!L2226 BY <2>7, <2>h, <1>u DEF D!R!L2226, D!R!Fixed, D!R!Own, Nx
  <2>8. CASE D!R!L2273
    <3>1. ri \in 1 .. Len(wl) /\ rpc = "L2273" BY <2>8 DEF D!R!L2273
    <3>2. Nx = ri /\ Nx' = ri + 1 /\ rpc' = "L2045" /\ ri' = ri BY <2>8, <3>1 DEF D!R!L2273, Nx
    <3>3. Cardinality(Rest(wl, ri)) = (IF wl[ri].h = Root THEN 1 ELSE 0) + Cardinality(Rest(wl, ri + 1))
      BY <3>1, RestStep
    <3>4. Cardinality(Rest(wl, ri + 1)) \in Nat BY <3>1, RestFinite
    <3>5. hdeps' = [hdeps EXCEPT ![wl[ri].h] = @ - 1] /\ UNCHANGED <<wost>>
      BY <2>8 DEF D!R!L2273, D!R!Item, D!R!Fixed
    <3>6. Root \in DOMAIN hdeps BY IdsEnum
    <3>7. hdeps'[Root] = hdeps[Root] - (IF wl[ri].h = Root THEN 1 ELSE 0) BY <3>5, <3>6
    <3>8. hdeps'[Root] = oext'[Root] + Cardinality(Rest(wl', Nx'))
      BY <3>2, <3>3, <3>4, <3>7, <2>h, <1>u
    <3>9. hdeps'[Root] \in Int BY <3>7
    <3>10. (wost'[Root] = "init" => oext'[Root] = 0) BY <3>5, <1>u
    <3>11. ri' \in 1 .. Len(wl') /\ rpc' \in Pcs /\ ri' \in Int BY <3>1, <3>2, <1>u
    <3>. QED BY <3>2, <3>8, <3>9, <3>10, <3>11
  <2>9. CASE D!R!L2045
    <3>1. ri \in 1 .. Len(wl) /\ rpc = "L2045" BY <2>9 DEF D!R!L2045
    <3>2. CASE hdeps[wl[ri].h] = 0 /\ wost[wl[ri].h] = "blocked"
      <4>1. rpc' = "L2016" /\ ri' = ri /\ UNCHANGED <<hdeps, wost>> BY <2>9, <3>2 DEF D!R!L2045, D!R!Item, D!R!Own
      <4>2. Nx = ri + 1 /\ Nx' = ri + 1 BY <3>1, <4>1 DEF Nx
      <4>. QED BY <3>1, <3>2, <4>1, <4>2, <2>h, <1>u
    <3>3. CASE ~(hdeps[wl[ri].h] = 0 /\ wost[wl[ri].h] = "blocked")
      <4>1. rpc' = "L729" /\ ri' = ri + 1 /\ UNCHANGED <<hdeps, wost>> BY <2>9, <3>3 DEF D!R!L2045, D!R!Item, D!R!Own
      <4>2. Nx = ri + 1 /\ Nx' = ri + 1 BY <3>1, <4>1 DEF Nx
      <4>. QED BY <3>1, <4>1, <4>2, <2>h, <1>u
    <3>. QED BY <3>2, <3>3
  <2>10. CASE D!R!L2016
    <3>1. ri \in 1 .. Len(wl) /\ rpc = "L2016" BY <2>10 DEF D!R!L2016
    <3>2. /\ rpc' = "L729" /\ ri' = ri + 1 /\ UNCHANGED hdeps
          /\ wost' = [wost EXCEPT ![wl[ri].h] = "init"]
      BY <2>10 DEF D!R!L2016, D!R!Item, D!R!Fixed
    <3>3. Nx = ri + 1 /\ Nx' = ri + 1 BY <3>1, <3>2 DEF Nx
    <3>4. Cardinality(Rest(wl, ri + 1)) \in Nat BY <3>1, RestFinite
    <3>5. CASE wl[ri].h = Root
      <4>1. hdeps[Root] = 0 BY <3>1, <3>5 DEF WakeInv
      <4>2. oext[Root] = 0 BY <4>1, <3>3, <3>4, <2>h
      <4>. QED BY <3>1, <3>2, <3>3, <4>1, <4>2, <2>h, <1>u
    <3>6. CASE wl[ri].h # Root
      <4>1. wost'[Root] = wost[Root] BY <3>2, <3>6, <1>0, IdsEnum DEF WakeInv
      <4>0. wost[Root] = "init" => oext[Root] = 0 BY <1>0 DEF WakeInv
      <4>2. (wost'[Root] = "init" => oext'[Root] = 0) BY <4>0, <4>1, <1>u
      <4>3. hdeps'[Root] = oext'[Root] + Cardinality(Rest(wl', Nx')) BY <3>2, <3>3, <2>h, <1>u
      <4>4. ri' \in 1 .. Len(wl') + 1 /\ ri' \in Int /\ hdeps'[Root] \in Int BY <3>1, <3>2, <1>u
      <4>. QED BY <3>2, <4>2, <4>3, <4>4
    <3>. QED BY <3>5, <3>6
  <2>. QED BY <2>0, <2>1, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7, <2>8, <2>9, <2>10
<1>. QED BY <1>3, <1>4, <1>5, <1>u2 DEF RA, WakeInv

\* E3745: the import-row handoff starts the wake with the derived count.
LEMMA StartWake ==
  ASSUME RA, IDP, E3745
  PROVE  RA'
<1>. USE DEF RA
<1>0. dpc = "start" /\ dlab \in {"imp", "reg"} BY DEF E3745
<1>u. UNCHANGED <<refs, hdeps, own, hcur, after, drid>> BY DEF E3745
<1>1. \A i \in D!Ids : RootCount(refs[i]) \in Nat /\ Listed \in Nat BY CRefs
<1>2. Listed' = Listed BY <1>u DEF Listed, ListedOf, RootCount, PosR
<1>3. hdeps[Root] = Listed BY <1>0
<1>4. CASE cs[drid] = "none"
  <2>1. cs' = [cs EXCEPT ![drid] = "resolved"] /\ dpc' = "ret" BY <1>4 DEF E3745
  <2>2. cs'[Root] # "blocked" => cs[Root] # "blocked" BY <2>1, <1>4, IdsEnum
  <2>. QED BY <2>1, <2>2, <1>u, <1>2, <1>3 DEF Parse
<1>5. CASE cs[drid] # "none" /\ dlab = "imp"
  <2>1. /\ dpc' = "wake" /\ rpc' = "L1019" /\ ri' = 0 /\ wl' = refs[drid]
        /\ oext' = [h \in D!Ids |-> hdeps[h] - D!R!Cnt(refs[drid], h)]
        /\ wost' = [h \in D!Ids |-> "blocked"] /\ UNCHANGED cs
    BY <1>5 DEF E3745
  <2>2. drid \in D!Ids \ {Root} BY <1>0, <1>5 DEF IDP
  <2>3. Root \in D!Ids BY IdsEnum
  <2>4. D!R!Cnt(refs[drid], Root) = LR(drid)
    BY DEF D!R!Cnt, D!R!Pos, D!R!Cardinality, Cardinality, LR, RootCount, PosR
  <2>5. oext'[Root] = Listed - LR(drid) BY <2>1, <2>3, <2>4, <1>3
  <2>6. IsList(wl') /\ Rest(wl', 1) = PosR(wl') BY <2>1, <2>2, RestOne
  <2>7. Nx' = 1 BY <2>1 DEF Nx
  <2>8. LR(drid) \in Nat /\ Listed - LR(drid) \in Nat
    BY <1>1, <2>2, OthersNat DEF Listed, LR
  <2>9. hdeps'[Root] = oext'[Root] + Cardinality(Rest(wl', Nx'))
    BY <2>1, <2>2, <2>5, <2>6, <2>7, <2>8, <1>u, <1>3 DEF LR, RootCount
  <2>10. WakeInv'
    BY <2>1, <2>2, <2>5, <2>9, <1>u, <1>2, <2>3 DEF WakeInv, Pcs, LR
  <2>. QED BY <2>1, <2>10, <1>u, <1>2 DEF Parse
<1>6. CASE cs[drid] # "none" /\ dlab # "imp"
  <2>1. dpc' = "D1019" /\ UNCHANGED cs BY <1>6 DEF E3745
  <2>. QED BY <2>1, <1>u, <1>2, <1>3 DEF Parse
<1>. QED BY <1>4, <1>5, <1>6

\* WakeRet: the return removes the woken list and keeps the relation. A
\* root release leaves no listed root reference.
LEMMA EndWake ==
  ASSUME RA, WakeRet
  PROVE  /\ RA'
         /\ hdeps'[Root] = Listed'
         /\ Listed' = Listed - LR(drid)
         /\ WakeRel(Root) => Listed' = 0
<1>. USE DEF RA
<1>0. dpc = "wake" /\ rpc = "done" /\ WakeInv BY DEF WakeRet
<1>1. /\ \A i \in D!Ids : RootCount(refs[i]) \in Nat /\ Listed \in Nat
      /\ drid \in D!Ids \ {Root} /\ IsList(wl) /\ wl = refs[drid]
  BY CRefs, <1>0 DEF WakeInv
<1>2. /\ refs' = [refs EXCEPT ![drid] = <<>>] /\ UNCHANGED <<hdeps, own, hcur, after, drid>>
      /\ dpc' = "ret"
      /\ cs' = [j \in D!Ids |-> IF j = drid THEN (IF rsst = "init" THEN "init" ELSE "resolved")
                                ELSE IF WakeRel(j) THEN "init" ELSE cs[j]]
  BY DEF WakeRet, dlocals
<1>3. Listed' = Listed - LR(drid) /\ \A i \in D!Ids : RootCount(refs'[i]) \in Nat
  <2>1. DOMAIN refs = D!Ids /\ drid \in D!Ids /\ RootCount(<<>>) \in Nat /\ RootCount(<<>>) = 0
    BY <1>1, EmptyList
  <2>2. /\ ListedOf([refs EXCEPT ![drid] = <<>>]) = ListedOf(refs) - RootCount(refs[drid]) + RootCount(<<>>)
        /\ \A i \in D!Ids : RootCount([refs EXCEPT ![drid] = <<>>][i]) \in Nat
    BY <2>1, <1>1, ListedUpd
  <2>3. ListedOf(refs) \in Nat /\ RootCount(refs[drid]) \in Nat BY <1>1, <2>1, OthersNat
  <2>. QED BY <2>1, <2>2, <2>3, <1>2 DEF Listed, LR
<1>4. Cardinality(Rest(wl, Nx)) = 0
  <2>1. Nx = ri /\ ri \in Int BY <1>0 DEF Nx, WakeInv
  <2>2. ri > Len(wl) \/ Len(wl) = 0 BY <1>0 DEF WakeInv
  <2>3. Cardinality(Rest(wl, ri)) = 0 BY <2>1, <2>2, <1>1, RestEmpty
  <2>. QED BY <2>1, <2>3
<1>7. LR(drid) <= Listed /\ LR(drid) \in Nat BY <1>1, OthersNat DEF Listed, LR
<1>5. hdeps[Root] = Listed - LR(drid)
  <2>1. hdeps[Root] = oext[Root] + Cardinality(Rest(wl, Nx)) BY <1>0 DEF WakeInv
  <2>2. oext[Root] = Listed - LR(drid) BY <1>0 DEF WakeInv
  <2>. QED BY <2>1, <2>2, <1>4, <1>7, <1>1
<1>6. hdeps'[Root] = Listed' BY <1>2, <1>3, <1>5
<1>8. Root \in D!Ids /\ Root # drid BY <1>1, IdsEnum
<1>9. cs'[Root] = IF WakeRel(Root) THEN "init" ELSE cs[Root] BY <1>2, <1>8
<1>10. WakeRel(Root) => Listed' = 0
  <2>1. WakeRel(Root) => oext[Root] = 0 BY <1>0 DEF WakeRel, WakeInv
  <2>. QED BY <2>1, <1>0, <1>3 DEF WakeInv
<1>11. cs'[Root] # "blocked" => Listed' = 0
  <2>1. CASE WakeRel(Root) BY <2>1, <1>10
  <2>2. CASE ~WakeRel(Root) BY <2>2, <1>9, <1>3, <1>7
  <2>. QED BY <2>1, <2>2
<1>12. /\ DOMAIN refs' = D!Ids /\ \A i \in D!Ids : IsList(refs'[i])
       /\ DOMAIN cs' = D!Ids /\ DOMAIN hdeps' = D!Ids /\ hdeps'[Root] \in Int
  BY <1>1, <1>2, EmptyList, <1>6, <1>3
<1>. QED BY <1>2, <1>3, <1>6, <1>10, <1>11, <1>12 DEF Parse

---- \* The root parse

\* The status of the root is blocked before a step iff after it.
LEMMA ParseStep ==
  ASSUME RA, IDP,
         \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370
         \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
  PROVE  RA'
<1>. USE DEF RA
<1>1. CASE D!D1019
  <2>1. dpc = "D1019" /\ cs[drid] = "pending" /\ dpc' = "D1028"
        /\ UNCHANGED <<refs, hdeps, cs, drid>>
    BY <1>1 DEF D!D1019, D!client, D!locals
  <2>. QED BY <2>1 DEF Parse, Listed, ListedOf, RootCount, PosR
<1>2. CASE D!D1028
  <2>1. /\ dpc = "D1028" /\ cs' = [cs EXCEPT ![drid] = "resolved"]
        /\ UNCHANGED <<refs, hdeps, drid, hcur>>
        /\ IF fn[drid] THEN dpc' = "P1344" /\ own' = drid /\ after' = "D1040"
           ELSE dpc' = "ret"
    BY <1>2 DEF D!D1028
  <2>2. cs'[Root] # "blocked" => cs[Root] # "blocked" BY <2>1, IdsEnum
  <2>3. Listed' = Listed BY <2>1 DEF Listed, ListedOf, RootCount, PosR
  <2>4. own' = Root /\ dpc' = "P1344" => cs'[Root] = "resolved" BY <2>1, IdsEnum
  <2>. QED BY <2>1, <2>2, <2>3, <2>4 DEF Parse
<1>3. CASE D!D1040
  <2>1. dpc = "D1040" /\ dpc' = "ret" /\ UNCHANGED <<refs, hdeps, cs>>
    BY <1>3 DEF D!D1040, D!locals
  <2>. QED BY <2>1 DEF Parse, Listed, ListedOf, RootCount, PosR
<1>4. CASE D!T325
  <2>1. /\ dpc = "start" /\ UNCHANGED <<refs, hdeps, drid, hcur>>
        /\ \/ cs[drid] = "none" /\ cs' = [cs EXCEPT ![drid] = "pending"] /\ dpc' = "T370"
           \/ cs[drid] = "resolved" /\ dpc' = "P1344" /\ own' = drid /\ after' = "T370"
              /\ UNCHANGED cs
           \/ dpc' = "T370" /\ UNCHANGED cs
    BY <1>4 DEF D!T325
  <2>2. cs'[Root] # "blocked" => cs[Root] # "blocked" BY <2>1, IdsEnum
  <2>3. Listed' = Listed BY <2>1 DEF Listed, ListedOf, RootCount, PosR
  <2>. QED BY <2>1, <2>2, <2>3 DEF Parse
<1>5. CASE D!T370
  <2>1. dpc = "T370" /\ dpc' = "ret" /\ UNCHANGED <<refs, hdeps, cs>>
    BY <1>5 DEF D!T370, D!locals
  <2>. QED BY <2>1 DEF Parse, Listed, ListedOf, RootCount, PosR
\* Within the parse: no count changes and the blocked status is kept.
<1>6. CASE D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
  <2>1. /\ dpc \in Parse /\ dpc' \in Parse
        /\ UNCHANGED <<refs, hdeps, own, hcur, after, drid>>
        /\ DOMAIN cs' = DOMAIN cs
        /\ (cs'[Root] = "blocked") = (cs[Root] = "blocked")
    <3>1. CASE D!P6542
      <4>1. dpc = "P6542" /\ dpc' \in {"P1237", "P6542", "P2672"}
            /\ UNCHANGED <<refs, hdeps, own, hcur, after, drid>>
        BY <3>1 DEF D!P6542
      <4>2. \/ UNCHANGED cs
            \/ cs' = [cs EXCEPT ![prow[pi][2][2]] = IF cs[prow[pi][2][2]] = "none" THEN "pending"
                                                   ELSE cs[prow[pi][2][2]]]
        BY <3>1 DEF D!P6542
      <4>4. Root \in DOMAIN cs BY IdsEnum
      <4>5. prow[pi][2][2] \in DOMAIN cs =>
              (((IF cs[prow[pi][2][2]] = "none" THEN "pending" ELSE cs[prow[pi][2][2]]) = "blocked")
               = (cs[prow[pi][2][2]] = "blocked"))
        OBVIOUS
      <4>3. DOMAIN cs' = DOMAIN cs /\ (cs'[Root] = "blocked") = (cs[Root] = "blocked")
        BY <4>2, <4>4, <4>5, ExKeep
      <4>. QED BY <4>1, <4>3 DEF Parse
    <3>2. CASE D!P2672
      <4>1. dpc = "P2672" /\ dpc' = "P2695" /\ UNCHANGED <<refs, hdeps, own, hcur, after, drid>>
        BY <3>2 DEF D!P2672, D!locals
      <4>2. cs' = [cs EXCEPT ![prow[pi][2][2]] = IF cs[prow[pi][2][2]] = "none" THEN "pending"
                                                 ELSE cs[prow[pi][2][2]]]
        BY <3>2 DEF D!P2672
      <4>4. Root \in DOMAIN cs BY IdsEnum
      <4>5. prow[pi][2][2] \in DOMAIN cs =>
              (((IF cs[prow[pi][2][2]] = "none" THEN "pending" ELSE cs[prow[pi][2][2]]) = "blocked")
               = (cs[prow[pi][2][2]] = "blocked"))
        OBVIOUS
      <4>3. DOMAIN cs' = DOMAIN cs /\ (cs'[Root] = "blocked") = (cs[Root] = "blocked")
        BY <4>2, <4>4, <4>5, ExKeep
      <4>. QED BY <4>1, <4>3 DEF Parse
    <3>3. CASE D!P2695
      <4>0. cs[prow[pi][2][2]] \in {"resolved", "init", "pending"} BY <3>3 DEF D!P2695, IDP
      <4>1. dpc = "P2695" /\ dpc' \in {"P2821", "P2357"}
            /\ UNCHANGED <<refs, hdeps, own, hcur, after, drid>>
        BY <3>3, <4>0 DEF D!P2695, D!locals
      <4>2. \/ UNCHANGED cs
            \/ cs[prow[pi][2][2]] = "resolved" /\ cs' = [cs EXCEPT ![prow[pi][2][2]] = "init"]
        BY <3>3, <4>0 DEF D!P2695
      <4>4. Root \in DOMAIN cs BY IdsEnum
      <4>3. DOMAIN cs' = DOMAIN cs /\ (cs'[Root] = "blocked") = (cs[Root] = "blocked")
        BY <4>2, <4>4, ExKeep
      <4>. QED BY <4>1, <4>3 DEF Parse
    <3>4. CASE D!P2821
      <4>1. dpc = "P2821" /\ dpc' = "P6542"
            /\ UNCHANGED <<refs, hdeps, own, hcur, after, drid, cs>>
        BY <3>4 DEF D!P2821, D!client
      <4>. QED BY <4>1 DEF Parse
    <3>. QED BY <3>1, <3>2, <3>3, <3>4, <1>6
  <2>2. Listed' = Listed BY <2>1 DEF Listed, ListedOf, RootCount, PosR
  <2>. QED BY <2>1, <2>2 DEF Parse
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6

LEMMA BeginParse ==
  ASSUME RA, P1344
  PROVE  RA'
<1>. USE DEF RA
<1>1. /\ dpc = "P1344" /\ dpc' = "P6542" /\ ~hcur' /\ cs' = [cs EXCEPT ![own] = "blocked"]
      /\ UNCHANGED <<refs, hdeps, own, after, drid>>
  BY DEF P1344
<1>2. Listed' = Listed BY <1>1 DEF Listed, ListedOf, RootCount, PosR
<1>3. CASE own = Root
  <2>1. cs[Root] = "resolved" BY <1>1, <1>3
  <2>2. Listed = 0 /\ hdeps[Root] = Listed BY <2>1, <1>1
  <2>3. cs'[Root] = "blocked" BY <1>1, <1>3, IdsEnum
  <2>. QED BY <1>1, <1>2, <2>2, <2>3, <1>3 DEF Parse
<1>4. CASE own # Root
  <2>1. cs'[Root] = cs[Root] BY <1>1, <1>4, IdsEnum
  <2>. QED BY <1>1, <1>2, <2>1, <1>4 DEF Parse
<1>. QED BY <1>3, <1>4

LEMMA AddRef ==
  ASSUME RA, IDP, P2357
  PROVE  RA'
<1>. USE DEF RA
<1>0. dpc = "P2357" BY DEF P2357
<1>1. /\ refs' = [refs EXCEPT ![prow[pi][2][2]] = Append(@, [h |-> own, e |-> fe, s |-> prow[pi][1]])]
      /\ hdeps' = [hdeps EXCEPT ![own] = IF hcur THEN @ + 1 ELSE 1]
      /\ hcur' /\ dpc' = "P6542" /\ UNCHANGED <<cs, own, after, drid>>
  BY DEF P2357
<1>2. prow[pi][2][2] \in D!Ids BY <1>0 DEF IDP
<1>3. \A i \in D!Ids : RootCount(refs[i]) \in Nat /\ Listed \in Nat BY CRefs
<1>4. DEFINE i0 == prow[pi][2][2]
             x == [h |-> own, e |-> fe, s |-> prow[pi][1]]
<1>5. /\ IsList(Append(refs[i0], x))
      /\ RootCount(Append(refs[i0], x)) = RootCount(refs[i0]) + (IF own = Root THEN 1 ELSE 0)
  BY <1>2, AppendC
<1>6. /\ Listed' = Listed + (IF own = Root THEN 1 ELSE 0)
      /\ \A i \in D!Ids : RootCount(refs'[i]) \in Nat
  <2>1. refs' = [refs EXCEPT ![i0] = Append(refs[i0], x)] BY <1>1, <1>2
  <2>2. RootCount(Append(refs[i0], x)) \in Nat BY <1>5, <1>3, <1>2
  <2>. QED BY <2>1, <2>2, <1>5, <1>3, <1>2, ListedUpd DEF Listed
<1>7. DOMAIN refs' = D!Ids /\ \A i \in D!Ids : IsList(refs'[i]) BY <1>1, <1>2, <1>5
<1>8. CASE own = Root
  <2>1. cs[Root] = "blocked" BY <1>0, <1>8 DEF Parse
  <2>2. hdeps[Root] = Listed BY <1>0
  <2>3. ~hcur => hdeps[Root] = 0 BY <1>0, <1>8 DEF Parse
  <2>4. hdeps'[Root] = IF hcur THEN hdeps[Root] + 1 ELSE 1 BY <1>1, <1>8, IdsEnum
  <2>6. Listed' = Listed + 1 BY <1>6, <1>8
  <2>5. hdeps'[Root] = Listed'
    <3>1. CASE hcur BY <2>2, <2>4, <2>6, <3>1, <1>3
    <3>2. CASE ~hcur BY <2>2, <2>3, <2>4, <2>6, <3>2, <1>3
    <3>. QED BY <3>1, <3>2
  <2>9. /\ DOMAIN hdeps' = D!Ids /\ hdeps'[Root] \in Int /\ DOMAIN cs' = D!Ids
        /\ cs'[Root] = "blocked" /\ after' \in {"D1040", "T370"} /\ hcur'
        /\ dpc' = "P6542" /\ own' = Root
    BY <1>0, <1>1, <1>6, <1>3, <2>1, <2>5, <1>8 DEF Parse
  <2>. QED BY <1>6, <1>7, <2>5, <2>9 DEF Parse
<1>9. CASE own # Root
  <2>1. hdeps'[Root] = hdeps[Root] BY <1>1, <1>9, IdsEnum
  <2>. QED BY <1>0, <1>1, <1>6, <1>7, <2>1, <1>9 DEF Parse
<1>. QED BY <1>8, <1>9

LEMMA EndParse ==
  ASSUME RA, P1237
  PROVE  RA'
<1>. USE DEF RA
<1>1. /\ dpc = "P1237" /\ dpc' = after
      /\ cs' = IF hcur /\ hdeps[own] > 0 THEN cs ELSE [cs EXCEPT ![own] = "init"]
      /\ UNCHANGED <<refs, hdeps, own, hcur, drid>>
  BY DEF P1237, dlocals
<1>2. after \in {"D1040", "T370"} BY <1>1 DEF Parse
<1>3. Listed' = Listed /\ hdeps[Root] = Listed /\ Listed \in Nat BY <1>1, CRefs DEF Listed, ListedOf, RootCount, PosR
<1>4. cs'[Root] # "blocked" => Listed' = 0
  <2>1. CASE own = Root /\ ~(hcur /\ hdeps[Root] > 0)
    <3>1. hdeps[Root] = 0 BY <2>1, <1>1, <1>3 DEF Parse
    <3>. QED BY <3>1, <1>3
  <2>2. CASE ~(own = Root /\ ~(hcur /\ hdeps[Root] > 0))
    <3>1. cs'[Root] = cs[Root] BY <2>2, <1>1, IdsEnum
    <3>. QED BY <3>1, <1>3
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF Parse

---- \* Invariance

THEOREM RAStep == RA /\ IDP /\ [Next]_vars => RA'
<1>. SUFFICES ASSUME RA, IDP, [Next]_vars PROVE RA' OBVIOUS
<1>1. CASE Producer BY <1>1, ProducerFrame, Frame
<1>2. CASE BeginRow
  <2>1. dpc = "idle" /\ dpc' = "start" /\ UNCHANGED <<refs, hdeps, cs>> BY <1>2 DEF BeginRow, dstate
  <2>. QED BY <2>1, EdgeStep
<1>3. CASE BeginRead
  <2>1. dpc = "idle" /\ dpc' = "start" /\ UNCHANGED <<refs, hdeps, cs>> BY <1>3 DEF BeginRead, dstate
  <2>. QED BY <2>1, EdgeStep
<1>4. CASE EndClient
  <2>1. dpc = "ret" /\ dpc' = "idle" /\ UNCHANGED <<refs, hdeps, cs>> BY <1>4 DEF EndClient, dstate
  <2>. QED BY <2>1, EdgeStep
<1>5. CASE ClientStep
  <2>0. \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
        \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
        \/ P2357 \/ P1237
    BY <1>5 DEF ClientStep
  <2>1. CASE E3745 BY <2>1, StartWake
  <2>2. CASE D!WakeStep
    <3>1. dpc = "wake" BY <2>2 DEF D!WakeStep
    <3>. QED BY <2>2, <3>1, WakeKeep
  <2>3. CASE WakeRet BY <2>3, EndWake
  <2>4. CASE \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370
             \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
    BY <2>4, ParseStep
  <2>5. CASE P1344 BY <2>5, BeginParse
  <2>6. CASE P2357 BY <2>6, AddRef
  <2>7. CASE P1237 BY <2>7, EndParse
  <2>. QED BY <2>0, <2>1, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7
<1>6. CASE Finished
  <2>1. UNCHANGED RV BY <1>6 DEF Finished, vars, clientV, dstate, dlocals, dwake, RV
  <2>. QED BY <2>1, Frame
<1>7. CASE UNCHANGED vars
  <2>1. UNCHANGED RV BY <1>7 DEF vars, clientV, dstate, dlocals, dwake, RV
  <2>. QED BY <2>1, Frame
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF Next, Client

THEOREM RASpec == Spec /\ []IDP => []RA
<1>1. Init => RA BY RAInit
<1>2. RA /\ IDP /\ [Next]_vars => RA' BY RAStep
<1>. QED BY <1>1, <1>2, PTL DEF Spec

---- \* The derived wake count and the zero direction of one run

\* In a wake of chunk drid, the outside root count is the root references
\* on the lists of the other chunks.
THEOREM WakeOut ==
  ASSUME RA, dpc = "wake"
  PROVE  /\ oext[Root] = ListedOf(refs) - RootCount(refs[drid])
         /\ oext[Root] \in Nat
         /\ hdeps[Root] >= oext[Root]
<1>1. WakeInv /\ drid \in D!Ids BY DEF RA, WakeInv
<1>2. \A i \in D!Ids : RootCount(refs[i]) \in Nat BY CRefs
<1>3. ListedOf(refs) - RootCount(refs[drid]) \in Nat BY <1>1, <1>2, OthersNat
<1>4. Cardinality(Rest(wl, Nx)) \in Nat
  <2>1. IsList(wl) BY <1>1, <1>2 DEF RA, WakeInv
  <2>2. Nx \in Int BY <1>1 DEF WakeInv, Nx
  <2>. QED BY <2>1, <2>2, RestFinite
<1>. QED BY <1>1, <1>3, <1>4 DEF WakeInv, Listed, LR

\* Zero direction: while another list still holds a root reference, the
\* root count stays positive through the whole wake, so the wake does not
\* release the root.
THEOREM OtherListKeepsRoot ==
  ASSUME RA, dpc = "wake", ListedOf(refs) - RootCount(refs[drid]) > 0
  PROVE  /\ hdeps[Root] > 0
         /\ ~(D!WakeStep /\ rpc = "L2045" /\ wl[ri].h = Root /\ rpc' = "L2016")
<1>0. /\ oext[Root] = ListedOf(refs) - RootCount(refs[drid]) /\ oext[Root] \in Nat
      /\ hdeps[Root] >= oext[Root]
  BY WakeOut
<1>1. hdeps[Root] > 0 BY <1>0 DEF RA
<1>2. ASSUME D!WakeStep, rpc = "L2045", wl[ri].h = Root, rpc' = "L2016" PROVE FALSE
  <2>1. D!R!L2045 BY <1>2 DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034,
          D!R!L1040, D!R!L729, D!R!L2215, D!R!L2226, D!R!L2273, D!R!L2016
  <2>2. hdeps[Root] = 0 BY <1>2, <2>1 DEF D!R!L2045, D!R!Item
  <2>. QED BY <1>1, <2>2
<1>. QED BY <1>1, <1>2

\* Between wakes: the return of a wake restores the root count, and a
\* release at the return leaves no root reference on any list.
THEOREM BetweenWakes ==
  ASSUME RA, WakeRet
  PROVE  /\ hdeps'[Root] = ListedOf(refs')
         /\ ListedOf(refs') = ListedOf(refs) - RootCount(refs[drid])
         /\ cs'[Root] = "init" => ListedOf(refs') = 0
<1>1. hdeps'[Root] = Listed' /\ Listed' = Listed - LR(drid) /\ (WakeRel(Root) => Listed' = 0)
  BY EndWake
<1>2. RA' BY EndWake
<1>3. cs'[Root] = "init" => Listed' = 0 BY <1>2 DEF RA
<1>. QED BY <1>1, <1>3 DEF Listed, LR
====
