---- MODULE RootListProj ----
EXTENDS Integers, FiniteSetTheorems, TLAPS

\* The deletion product of two live H runs, each through RootRow: Bg with
\* every root field and Sm with the kept fields (LLP 0173 B11 deletion).
\* The loads need the top-level WakeRel and node --stack-size=30000.
\*
\* The deletion map is a constant: kept is the set of kept Bg fields,
\* pos(k) is the Sm field of kept field k, sg maps each Bg chunk ID to
\* its Sm ID, KI is the set of kept keys, and BR and SR are the root rows
\* that the two parses read. RowP states the deletion of the row,
\* including the exact field slots and B11 K2 (a kept key keeps its
\* first field). LP assumes IDP and RP for each run and that each
\* parse reads its root row.
\*
\* Each product step moves Bg alone, Sm alone or both. Removed fields and
\* removed import rows move Bg alone. Kept fields, kept import rows, the
\* parse entry and the P6542 end test move both. P1237 can move alone,
\* as can producer steps, row edges and the other root statements.
\* Wake returns for kept keys move both, other wake steps move alone.
\*
\* Proved: the per-list root accounting and kept-slot alignment. Each Sm
\* list holds as many root references as its Bg list holds at kept fields,
\* a removed key's Bg list holds none at kept fields, and kept keys agree
\* in status up to resolved and initialized. This is not released-value
\* agreement and not completion preservation: the root status, the filled
\* values, the queues and termination are not related here. That every
\* deletion run of Bg is a run of this product (the follower step is
\* enabled, and the two wires give the same kept import rows) is not
\* proved: the joint guards state it.
CONSTANTS Pool, NFb, NFs, kept, pos, sg, KI, BR, SR

\* The assumption of FlightScalarRunWake for each run.
ASSUME LinkConst == NFb \in Nat \ {0} /\ NFs \in Nat \ {0} /\ Cardinality(Pool) <= 3

VARIABLES
  blab, bin, bcpc, brcur, brtoks, brid, brdone, bptask, bdone, breg, btid,
  btok, bpc, bws, bnci, bpend, bimp, bv, beid, bsid, bname, bret, ba0, bp0,
  bst, bdest, bpiped, bjob, bph, bfd, bbatch, bpinged, bfirstQ, bopenQ,
  bwMic, bwMac, bresQ, brs, bmodel, bmode, bresd, bncap, bdlab, bdpc, bfe,
  bcs, bcrow, bcval, bobj, brefs, bfn, bhval, bhdeps, biq, brq, bdrid,
  bown, bprow, bcap, bpi, bpv, bhcur, bafter, bda0, brpc, brsst, bri, bwl,
  bokind, boext, bwfill, bwost, bwoval, bwrelAt, bwrelOK, bwnrel, bck,
  bckc, bchead, bwire, bcraw, bdem0, bskip, bearly, bseen, bwres, bflowBy,
  bdrainW, bheld
VARIABLES
  slab, sin, scpc, srcur, srtoks, srid, srdone, sptask, sdone, sreg, stid,
  stok, spc, sws, snci, spend, simp, sv, seid, ssid, sname, sret, sa0, sp0,
  sst, sdest, spiped, sjob, sph, sfd, sbatch, spinged, sfirstQ, sopenQ,
  swMic, swMac, sresQ, srs, smodel, smode, sresd, sncap, sdlab, sdpc, sfe,
  scs, scrow, scval, sobj, srefs, sfn, shval, shdeps, siq, srq, sdrid,
  sown, sprow, scap, spi, spv, shcur, safter, sda0, srpc, srsst, sri, swl,
  sokind, soext, swfill, swost, swoval, swrelAt, swrelOK, swnrel, sck,
  sckc, schead, swire, scraw, sdem0, sskip, searly, sseen, swres, sflowBy,
  sdrainW, sheld

B == INSTANCE RootRow WITH Pool <- Pool, NF <- NFb,
          lab <- blab, in <- bin, cpc <- bcpc, rcur <- brcur,
          rtoks <- brtoks, rid <- brid, rdone <- brdone, ptask <- bptask,
          done <- bdone, reg <- breg, tid <- btid, tok <- btok, pc <- bpc,
          ws <- bws, nci <- bnci, pend <- bpend, imp <- bimp, v <- bv,
          eid <- beid, sid <- bsid, name <- bname, ret <- bret, a0 <- ba0,
          p0 <- bp0, st <- bst, dest <- bdest, piped <- bpiped,
          job <- bjob, ph <- bph, fd <- bfd, batch <- bbatch,
          pinged <- bpinged, firstQ <- bfirstQ, openQ <- bopenQ,
          wMic <- bwMic, wMac <- bwMac, resQ <- bresQ, rs <- brs,
          model <- bmodel, mode <- bmode, resd <- bresd, ncap <- bncap,
          dlab <- bdlab, dpc <- bdpc, fe <- bfe, cs <- bcs, crow <- bcrow,
          cval <- bcval, obj <- bobj, refs <- brefs, fn <- bfn,
          hval <- bhval, hdeps <- bhdeps, iq <- biq, rq <- brq,
          drid <- bdrid, own <- bown, prow <- bprow, cap <- bcap,
          pi <- bpi, pv <- bpv, hcur <- bhcur, after <- bafter,
          da0 <- bda0, rpc <- brpc, rsst <- brsst, ri <- bri, wl <- bwl,
          okind <- bokind, oext <- boext, wfill <- bwfill, wost <- bwost,
          woval <- bwoval, wrelAt <- bwrelAt, wrelOK <- bwrelOK,
          wnrel <- bwnrel, ck <- bck, ckc <- bckc, chead <- bchead,
          wire <- bwire, craw <- bcraw, dem0 <- bdem0, skip <- bskip,
          early <- bearly, seen <- bseen, wres <- bwres, flowBy <- bflowBy,
          drainW <- bdrainW, held <- bheld
Sm == INSTANCE RootRow WITH Pool <- Pool, NF <- NFs,
          lab <- slab, in <- sin, cpc <- scpc, rcur <- srcur,
          rtoks <- srtoks, rid <- srid, rdone <- srdone, ptask <- sptask,
          done <- sdone, reg <- sreg, tid <- stid, tok <- stok, pc <- spc,
          ws <- sws, nci <- snci, pend <- spend, imp <- simp, v <- sv,
          eid <- seid, sid <- ssid, name <- sname, ret <- sret, a0 <- sa0,
          p0 <- sp0, st <- sst, dest <- sdest, piped <- spiped,
          job <- sjob, ph <- sph, fd <- sfd, batch <- sbatch,
          pinged <- spinged, firstQ <- sfirstQ, openQ <- sopenQ,
          wMic <- swMic, wMac <- swMac, resQ <- sresQ, rs <- srs,
          model <- smodel, mode <- smode, resd <- sresd, ncap <- sncap,
          dlab <- sdlab, dpc <- sdpc, fe <- sfe, cs <- scs, crow <- scrow,
          cval <- scval, obj <- sobj, refs <- srefs, fn <- sfn,
          hval <- shval, hdeps <- shdeps, iq <- siq, rq <- srq,
          drid <- sdrid, own <- sown, prow <- sprow, cap <- scap,
          pi <- spi, pv <- spv, hcur <- shcur, after <- safter,
          da0 <- sda0, rpc <- srpc, rsst <- srsst, ri <- sri, wl <- swl,
          okind <- sokind, oext <- soext, wfill <- swfill, wost <- swost,
          woval <- swoval, wrelAt <- swrelAt, wrelOK <- swrelOK,
          wnrel <- swnrel, ck <- sck, ckc <- sckc, chead <- schead,
          wire <- swire, craw <- scraw, dem0 <- sdem0, skip <- sskip,
          early <- searly, seen <- sseen, wres <- swres, flowBy <- sflowBy,
          drainW <- sdrainW, held <- sheld


Ids == {0, 1, 2, 3}
Root == 0
FP == {"P6542", "P2672", "P2695", "P2357", "P2821"}
Key(k) == BR[k][2][2]
\* Kept root references of a Bg list: the slot of a reference is the
\* field that appended it.
KPos(q) == {j \in DOMAIN q : q[j].h = Root /\ q[j].s[2] \in kept}
KC(q) == Cardinality(KPos(q))
\* The parse and the import row entry do not tell resolved from initialized.
Cl(x) == IF x = "init" THEN "resolved" ELSE x

RowP ==
  /\ B!IsList(BR) /\ B!IsList(SR)
  /\ kept \subseteq 1 .. Len(BR)
  /\ pos \in [kept -> 1 .. Len(SR)]
  /\ \A m, n \in kept : m < n => pos[m] < pos[n]
  /\ \A j \in 1 .. Len(SR) : \E m \in kept : pos[m] = j
  /\ \A k \in 1 .. Len(BR) : BR[k][1] = <<"f", k>> /\ BR[k][2][1] = "$" /\ Key(k) \in Ids \ {Root}
  /\ \A k \in kept : SR[pos[k]][1] = <<"f", pos[k]>> /\ SR[pos[k]][2][1] = "$" /\ SR[pos[k]][2][2] = sg[Key(k)]
  /\ KI = {Key(k) : k \in kept}
  /\ \A k \in 1 .. Len(BR) : Key(k) \in KI => \E m \in kept : m <= k /\ Key(m) = Key(k)
  /\ sg \in [Ids -> Ids] /\ sg[Root] = Root
  /\ \A i, j \in Ids : i # j => sg[i] # sg[j]

LP ==
  /\ B!IDP /\ Sm!IDP /\ B!RP /\ Sm!RP
  /\ bdpc = "P1344" => bprow = BR
  /\ sdpc = "P1344" => sprow = SR

FPRel ==
  /\ bprow = BR /\ sprow = SR
  /\ bpi \in 1 .. Len(BR) + 1 /\ spi \in 1 .. Len(SR) + 1
  /\ bdpc # "P6542" => bpi <= Len(BR)
  /\ \A m \in kept : m < bpi <=> pos[m] < spi
  /\ IF bpi \in kept THEN sdpc = bdpc ELSE sdpc = "P6542"
  /\ \A m \in 1 .. bpi - 1 : bcs[Key(m)] \in {"pending", "init"}
  /\ bdpc = "P2821" => bcs[Key(bpi)] = "init"
  /\ bdpc = "P2357" => bcs[Key(bpi)] = "pending"

AtSlot(q, k) == \E j \in DOMAIN q : q[j].h = Root /\ q[j].s = <<"f", k>>
SlotProj == \A i \in KI : \A k \in kept :
  AtSlot(brefs[i], k) <=> AtSlot(srefs[sg[i]], pos[k])

PL == \A i \in Ids : Sm!RootCount(srefs[sg[i]]) = KC(brefs[i])
RemZ == \A i \in Ids \ KI : KC(brefs[i]) = 0
CsK == \A i \in KI : Cl(scs[sg[i]]) = Cl(bcs[i])

PInv ==
  /\ B!RA /\ Sm!RA /\ B!RI /\ Sm!RI
  /\ PL /\ RemZ /\ CsK /\ SlotProj
  /\ (bdpc \in FP) = (sdpc \in FP)
  /\ bdpc \in FP => FPRel

---- \* The product

BOK ==
  \/ bdpc \in B!RSt
  \/ bdpc = "start" /\ bdlab \in {"reg", "read0"}
  \/ bdpc = "start" /\ bdlab = "imp" /\ bdrid \notin KI
  \/ bdpc = "wake" /\ (brpc # "done" \/ bdrid \notin KI)
  \/ bdpc \in FP /\ bpi \in (1 .. Len(BR)) \ kept
SOK ==
  \/ sdpc \in Sm!RSt
  \/ sdpc = "start" /\ sdlab \in {"reg", "read0"}
  \/ sdpc = "wake" /\ srpc # "done"
JOK ==
  \/ bdpc = "P1344" /\ sdpc = "P1344"
  \/ /\ bdpc = "start" /\ sdpc = "start" /\ bdlab = "imp" /\ sdlab = "imp"
     /\ bdrid \in KI /\ sdrid = sg[bdrid]
  \/ /\ bdpc = "wake" /\ sdpc = "wake" /\ brpc = "done" /\ srpc = "done"
     /\ bdrid \in KI /\ sdrid = sg[bdrid]
  \/ bdpc \in FP /\ (bpi \in kept \/ bpi > Len(BR))

BProd == B!Producer /\ UNCHANGED Sm!vars
SProd == Sm!Producer /\ UNCHANGED B!vars
BEdge == (B!BeginRow \/ B!BeginRead \/ B!EndClient) /\ UNCHANGED Sm!vars
SEdge == (Sm!BeginRow \/ Sm!BeginRead \/ Sm!EndClient) /\ UNCHANGED B!vars
BAlone == B!ClientStep /\ UNCHANGED Sm!vars /\ BOK
SAlone == Sm!ClientStep /\ UNCHANGED B!vars /\ SOK
Joint == B!ClientStep /\ Sm!ClientStep /\ JOK

PInit == B!Init /\ Sm!Init
PNext == BProd \/ SProd \/ BEdge \/ SEdge \/ BAlone \/ SAlone \/ Joint
pv == <<B!vars, Sm!vars>>
PSpec == PInit /\ [][PNext]_pv

---- \* Facts

LEMMA Inst ==
  /\ NFb \in Nat \ {0} /\ B!Cardinality(Pool) <= 3
  /\ NFs \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3
BY LinkConst DEF B!Cardinality, Sm!Cardinality, Cardinality

LEMMA Facts ==
  /\ B!D!Ids = Ids /\ Sm!D!Ids = Ids /\ B!Root = Root /\ Sm!Root = Root
  /\ B!FP = FP /\ Sm!FP = FP
BY DEF Ids, Root, B!D!Ids, Sm!D!Ids, B!Root, Sm!Root, B!D!Root, Sm!D!Root, FP, B!FP, Sm!FP

LEMMA SameC ==
  ASSUME NEW q
  PROVE  /\ Sm!RootCount(q) = B!RootCount(q) /\ Sm!IsList(q) = B!IsList(q)
         /\ Sm!ListedOf(q) = B!ListedOf(q)
<1>1. Sm!PosR(q) = B!PosR(q) BY DEF Sm!PosR, B!PosR, Sm!Root, B!Root, Sm!D!Root, B!D!Root
<1>2. Sm!RootCount(q) = B!RootCount(q) BY <1>1 DEF Sm!RootCount, B!RootCount, Sm!Cardinality, B!Cardinality
<1>3. Sm!IsList(q) = B!IsList(q) BY DEF Sm!IsList, B!IsList, Sm!LElems, B!LElems
<1>4. \A i \in {0, 1, 2, 3} : Sm!RootCount(q[i]) = B!RootCount(q[i])
  <2>. SUFFICES ASSUME NEW i \in {0, 1, 2, 3} PROVE Sm!RootCount(q[i]) = B!RootCount(q[i]) OBVIOUS
  <2>1. Sm!PosR(q[i]) = B!PosR(q[i]) BY DEF Sm!PosR, B!PosR, Sm!Root, B!Root, Sm!D!Root, B!D!Root
  <2>. QED BY <2>1 DEF Sm!RootCount, B!RootCount, Sm!Cardinality, B!Cardinality
<1>5. Sm!ListedOf(q) = B!ListedOf(q) BY <1>4 DEF Sm!ListedOf, B!ListedOf
<1>. QED BY <1>2, <1>3, <1>5

LEMMA KCBound ==
  ASSUME NEW q, B!IsList(q)
  PROVE  /\ IsFiniteSet(KPos(q)) /\ KC(q) \in Nat /\ KC(q) <= B!RootCount(q)
<1>1. IsFiniteSet(B!PosR(q)) /\ B!RootCount(q) \in Nat /\ B!RootCount(q) = Cardinality(B!PosR(q))
  BY Inst, B!CNat DEF B!IsFiniteSet, IsFiniteSet, B!RootCount, B!Cardinality, Cardinality
<1>2. KPos(q) \subseteq B!PosR(q) BY Facts DEF KPos, B!PosR
<1>3. IsFiniteSet(KPos(q)) BY <1>1, <1>2, FS_Subset
<1>4. KC(q) <= B!RootCount(q) BY <1>1, <1>2, <1>3, FS_Subset DEF KC
<1>. QED BY <1>3, <1>4, FS_CardinalityType DEF KC

LEMMA KCEmpty == KC(<<>>) = 0
<1>1. KPos(<<>>) = {} BY DEF KPos
<1>. QED BY <1>1, FS_EmptySet DEF KC

LEMMA SlotEmpty == \A k : ~AtSlot(<<>>, k)
BY DEF AtSlot

LEMMA SlotAppend ==
  ASSUME NEW q, B!IsList(q), NEW x, NEW k
  PROVE AtSlot(Append(q, x), k) <=> AtSlot(q, k) \/ (x.h = Root /\ x.s = <<"f", k>>)
<1>1. /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x
      /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  BY Inst, B!AppendList
<1>2. DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat BY Inst, B!ListLen
<1>3. DOMAIN Append(q, x) = DOMAIN q \cup {Len(q) + 1} BY <1>1, <1>2
<1>. QED BY <1>1, <1>2, <1>3 DEF AtSlot

LEMMA KCAppend ==
  ASSUME NEW q, B!IsList(q), NEW x
  PROVE  KC(Append(q, x)) = KC(q) + (IF x.h = Root /\ x.s[2] \in kept THEN 1 ELSE 0)
<1>1. /\ B!IsList(Append(q, x))
      /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
      /\ Append(q, x)[Len(q) + 1] = x
      /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  BY Inst, B!AppendList
<1>2. DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat BY Inst, B!ListLen
<1>3. IsFiniteSet(KPos(q)) /\ KC(q) \in Nat BY KCBound
<1>4. Len(q) + 1 \notin KPos(q) BY <1>2 DEF KPos
<1>5. CASE x.h = Root /\ x.s[2] \in kept
  <2>1. KPos(Append(q, x)) = KPos(q) \cup {Len(q) + 1} BY <1>1, <1>2, <1>5 DEF KPos
  <2>. QED BY <2>1, <1>3, <1>4, <1>5, FS_AddElement DEF KC
<1>6. CASE ~(x.h = Root /\ x.s[2] \in kept)
  <2>1. KPos(Append(q, x)) = KPos(q) BY <1>1, <1>2, <1>6 DEF KPos
  <2>. QED BY <2>1, <1>6, <1>3 DEF KC
<1>. QED BY <1>5, <1>6

---- \* Positions

LEMMA PosAt ==
  ASSUME RowP, NEW b \in kept, NEW s \in 1 .. Len(SR) + 1,
         \A m \in kept : m < b <=> pos[m] < s
  PROVE  s = pos[b]
<1>1. Len(SR) \in Nat BY Inst, B!ListLen DEF RowP
<1>2. pos[b] \in 1 .. Len(SR) /\ ~(pos[b] < s) BY DEF RowP
<1>3. CASE s <= Len(SR)
  <2>0. s \in 1 .. Len(SR) BY <1>1, <1>3
  <2>1. \E m \in kept : pos[m] = s BY <2>0 DEF RowP
  <2>2. ASSUME NEW m \in kept, pos[m] = s PROVE s = pos[b]
    <3>1. kept \subseteq Nat BY Inst, B!ListLen DEF RowP
    <3>2. ~(m < b) BY <2>2
    <3>3. ~(b < m) BY <2>2, <1>2 DEF RowP
    <3>. QED BY <2>2, <3>1, <3>2, <3>3
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, <1>3

LEMMA PosEnd ==
  ASSUME RowP, NEW b \in Int, b > Len(BR), NEW s \in 1 .. Len(SR) + 1,
         \A m \in kept : m < b <=> pos[m] < s
  PROVE  s > Len(SR)
<1>1. Len(SR) \in Nat /\ Len(BR) \in Nat BY Inst, B!ListLen DEF RowP
<1>2. ASSUME s <= Len(SR) PROVE FALSE
  <2>0. s \in 1 .. Len(SR) BY <1>1, <1>2
  <2>1. \E m \in kept : pos[m] = s BY <2>0 DEF RowP
  <2>2. ASSUME NEW m \in kept, pos[m] = s PROVE FALSE
    <3>1. m < b BY <1>1 DEF RowP
    <3>. QED BY <2>2, <3>1
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2

LEMMA PosNext ==
  ASSUME RowP, NEW b \in kept
  PROVE  \A m \in kept : m < b + 1 <=> pos[m] < pos[b] + 1
<1>1. kept \subseteq Nat /\ pos \in [kept -> Nat] BY Inst, B!ListLen DEF RowP
<1>2. \A m, n \in kept : m < n => pos[m] < pos[n] BY DEF RowP
<1>. SUFFICES ASSUME NEW m \in kept PROVE m < b + 1 <=> pos[m] < pos[b] + 1 OBVIOUS
<1>3. m < b => pos[m] < pos[b] BY <1>2
<1>4. b < m => pos[b] < pos[m] BY <1>2
<1>. QED BY <1>1, <1>3, <1>4

---- \* Initial state

THEOREM PInitInv == RowP /\ PInit => PInv
<1>. SUFFICES ASSUME RowP, PInit PROVE PInv OBVIOUS
<1>1. B!RA /\ Sm!RA /\ B!RI /\ Sm!RI BY Inst, B!RAInit, Sm!RAInit, B!RIInit, Sm!RIInit DEF PInit
<1>2. brefs = [i \in Ids |-> <<>>] /\ srefs = [i \in Ids |-> <<>>]
      /\ bcs = [i \in Ids |-> "none"] /\ scs = [i \in Ids |-> "none"]
      /\ bdpc = "idle" /\ sdpc = "idle"
  BY Facts DEF PInit, B!Init, Sm!Init
<1>3. Sm!RootCount(<<>>) = 0 BY Inst, Sm!EmptyList
<1>4. \A i \in Ids : sg[i] \in Ids => Sm!RootCount(srefs[sg[i]]) = 0 BY <1>2, <1>3
<1>5. KC(<<>>) = 0 BY KCEmpty
<1>6. sg \in [Ids -> Ids] BY DEF RowP
<1>7. PL /\ RemZ /\ CsK /\ SlotProj BY <1>2, <1>3, <1>5, <1>6, SlotEmpty DEF PL, RemZ, CsK, SlotProj, RowP, Ids
<1>8. bdpc \notin FP /\ sdpc \notin FP BY <1>2 DEF FP
<1>. QED BY <1>1, <1>7, <1>8 DEF PInv

---- \* Step lemmas

Rest == /\ PL /\ RemZ /\ CsK /\ SlotProj
        /\ (bdpc \in FP) = (sdpc \in FP)
        /\ bdpc \in FP => FPRel

LEMMA BFrame ==
  ASSUME UNCHANGED B!vars
  PROVE  UNCHANGED <<bdpc, bdrid, bdlab, brefs, bcs, bown, bpi, bprow, brpc>>
BY DEF B!vars, B!callerV, B!schedV, B!clientV, B!dstate, B!dlocals, B!dwake, B!joinV, B!ghostV

LEMMA SFrame ==
  ASSUME UNCHANGED Sm!vars
  PROVE  UNCHANGED <<sdpc, sdrid, sdlab, srefs, scs, sown, spi, sprow, srpc>>
BY DEF Sm!vars, Sm!callerV, Sm!schedV, Sm!clientV, Sm!dstate, Sm!dlocals, Sm!dwake,
       Sm!joinV, Sm!ghostV

LEMMA RestKeep ==
  ASSUME PInv, UNCHANGED <<brefs, bcs, bdpc, bpi, bprow, srefs, scs, sdpc, spi, sprow>>
  PROVE  Rest'
BY DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel

LEMMA RestNoFP ==
  ASSUME bdpc' \notin FP, sdpc' \notin FP, PL', RemZ', CsK', SlotProj'
  PROVE  Rest'
BY DEF Rest

LEMMA RowFacts ==
  ASSUME RowP
  PROVE  /\ Len(BR) \in Nat /\ Len(SR) \in Nat
         /\ kept \subseteq Nat
         /\ KI \subseteq Ids \ {Root}
         /\ \A i \in Ids : sg[i] \in Ids
         /\ \A i \in KI : sg[i] \in Ids \ {Root}
         /\ \A k \in kept : Key(k) \in KI
<1>1. Len(BR) \in Nat /\ Len(SR) \in Nat BY Inst, B!ListLen DEF RowP
<1>2. KI \subseteq Ids \ {Root} BY DEF RowP
<1>3. \A i \in KI : sg[i] # Root
  <2>. SUFFICES ASSUME NEW i \in KI, sg[i] = Root PROVE FALSE OBVIOUS
  <2>1. i \in Ids /\ i # Root BY <1>2
  <2>2. Root \in Ids /\ sg[Root] = Root BY DEF RowP, Ids, Root
  <2>. QED BY <2>1, <2>2 DEF RowP
<1>. QED BY <1>1, <1>2, <1>3 DEF RowP

LEMMA ClStep ==
  ASSUME NEW x, NEW y, Cl(x) = Cl(y)
  PROVE  /\ Cl(IF x = "none" THEN "pending" ELSE x) = Cl(IF y = "none" THEN "pending" ELSE y)
         /\ (x = "none") = (y = "none")
         /\ (x = "pending") = (y = "pending")
BY DEF Cl

\* Bg alone outside the parse, or Sm alone: a root statement, a root row
\* entry, a wake statement, a removed import row, a producer step or a
\* row edge.
LEMMA BOutside ==
  ASSUME RowP, PInv, LP, BAlone, bdpc \notin FP
  PROVE  Rest'
<1>0. /\ B!RA /\ B!RI /\ B!RP /\ B!IDP /\ B!ClientStep /\ BOK
      /\ UNCHANGED <<sdpc, sdrid, sdlab, srefs, scs, sown, spi, sprow, srpc>>
  BY SFrame DEF PInv, LP, BAlone
<1>a. sdpc \notin FP BY DEF PInv
<1>f. /\ Len(BR) \in Nat /\ KI \subseteq Ids \ {Root} /\ \A i \in Ids : sg[i] \in Ids
  BY RowFacts
<1>1. CASE bdpc \in B!RSt \/ (bdpc = "start" /\ bdlab \in {"reg", "read0"})
  <2>1. /\ brefs' = brefs /\ \A i \in Ids \ {Root} : bcs'[i] = bcs[i]
        /\ bdpc # "P1344" /\ bdpc' \notin FP
    BY <1>0, <1>1, Inst, B!RootKeeps, Facts DEF B!RSt
  <2>2. PL' /\ RemZ' /\ SlotProj' BY <2>1, <1>0 DEF PInv, PL, RemZ, SlotProj
  <2>3. CsK' BY <2>1, <1>0, <1>f DEF PInv, CsK
  <2>. QED BY <2>1, <2>2, <2>3, <1>0, <1>a, RestNoFP
<1>2. CASE bdpc = "start" /\ bdlab = "imp" /\ bdrid \notin KI
  <2>1. /\ brefs' = brefs
        /\ bcs[bdrid] = "none" => bcs' = [bcs EXCEPT ![bdrid] = "resolved"] /\ bdpc' = "ret"
        /\ bcs[bdrid] # "none" => bcs' = bcs /\ bdpc' = "wake"
    BY <1>0, <1>2, Inst, B!ImpKeeps
  <2>0. DOMAIN bcs = Ids BY <1>0, Facts DEF B!RA
  <2>2. \A i \in KI : bcs'[i] = bcs[i]
    <3>1. CASE bcs[bdrid] = "none" BY <3>1, <2>0, <2>1, <1>2, <1>f
    <3>2. CASE bcs[bdrid] # "none" BY <3>2, <2>1
    <3>. QED BY <3>1, <3>2
  <2>3. bdpc' \notin FP BY <2>1 DEF FP
  <2>. QED BY <2>1, <2>2, <2>3, <1>0, <1>a, RestNoFP DEF PInv, PL, RemZ, CsK, SlotProj
<1>3. CASE bdpc = "wake" /\ brpc # "done"
  <2>1. UNCHANGED <<brefs, bcs>> /\ bdpc' = "wake" BY <1>0, <1>3, Inst, B!WakeKeeps
  <2>. QED BY <2>1, <1>0, <1>a, RestNoFP DEF PInv, PL, RemZ, CsK, SlotProj, FP
<1>4. CASE bdpc = "wake" /\ brpc = "done" /\ bdrid \notin KI
  <2>1. /\ brefs' = [brefs EXCEPT ![bdrid] = <<>>]
        /\ \A i \in Ids \ {bdrid, Root} : bcs'[i] = bcs[i]
        /\ bdrid \in Ids \ {Root} /\ bdpc' = "ret"
    BY <1>0, <1>4, Inst, B!RetKeeps, Facts
  <2>2. DOMAIN brefs = Ids BY <1>0, Facts DEF B!RA
  <2>3. KC(brefs[bdrid]) = 0 /\ KC(<<>>) = 0 BY <1>4, <2>1, KCEmpty DEF PInv, RemZ
  <2>4. \A i \in Ids : KC(brefs'[i]) = KC(brefs[i]) BY <2>1, <2>2, <2>3
  <2>5. PL' /\ RemZ' BY <2>4, <1>0 DEF PInv, PL, RemZ
  <2>6. CsK' BY <2>1, <1>0, <1>4, <1>f DEF PInv, CsK
  <2>7. SlotProj'
    <3>1. \A i \in KI : brefs'[i] = brefs[i] BY <2>1, <2>2, <1>4, <1>f
    <3>. QED BY <3>1, <1>0 DEF PInv, SlotProj
  <2>. QED BY <2>1, <2>5, <2>6, <2>7, <1>0, <1>a, RestNoFP DEF FP
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4 DEF BOK

LEMMA SOutside ==
  ASSUME RowP, PInv, LP, SAlone
  PROVE  Rest'
<1>0. /\ Sm!RA /\ Sm!RI /\ Sm!RP /\ Sm!ClientStep /\ SOK
      /\ UNCHANGED <<bdpc, bdrid, bdlab, brefs, bcs, bown, bpi, bprow, brpc>>
  BY BFrame DEF PInv, LP, SAlone
<1>a. sdpc \notin FP BY <1>0 DEF SOK, Sm!RSt, FP
<1>b. bdpc \notin FP BY <1>a DEF PInv
<1>f. \A i \in KI : sg[i] \in Ids \ {Root} BY RowFacts
<1>1. CASE sdpc \in Sm!RSt \/ (sdpc = "start" /\ sdlab \in {"reg", "read0"})
  <2>1. /\ srefs' = srefs /\ \A i \in Ids \ {Root} : scs'[i] = scs[i]
        /\ sdpc # "P1344" /\ sdpc' \notin FP
    BY <1>0, <1>1, Inst, Sm!RootKeeps, Facts DEF Sm!RSt
  <2>2. PL' /\ RemZ' /\ SlotProj' BY <2>1, <1>0 DEF PInv, PL, RemZ, SlotProj
  <2>3. CsK' BY <2>1, <1>0, <1>f DEF PInv, CsK
  <2>. QED BY <2>1, <2>2, <2>3, <1>0, <1>b, RestNoFP
<1>2. CASE sdpc = "wake" /\ srpc # "done"
  <2>1. UNCHANGED <<srefs, scs>> /\ sdpc' = "wake" BY <1>0, <1>2, Inst, Sm!WakeKeeps
  <2>. QED BY <2>1, <1>0, <1>b, RestNoFP DEF PInv, PL, RemZ, CsK, SlotProj, FP
<1>. QED BY <1>0, <1>1, <1>2 DEF SOK

\* Bg alone at a removed field.
LEMMA BField ==
  ASSUME RowP, PInv, LP, BAlone, bdpc \in FP
  PROVE  Rest'
<1>0. /\ B!RA /\ B!RI /\ B!IDP /\ B!ClientStep /\ BOK
      /\ UNCHANGED <<sdpc, sdrid, sdlab, srefs, scs, sown, spi, sprow, srpc>>
  BY SFrame DEF PInv, LP, BAlone
<1>1. bpi \in (1 .. Len(BR)) \ kept BY <1>0 DEF BOK, B!RSt, FP
<1>2. FPRel BY DEF PInv
<1>3. /\ bprow = BR /\ sprow = SR /\ sdpc = "P6542"
      /\ \A m \in kept : m < bpi <=> pos[m] < spi
      /\ \A m \in 1 .. bpi - 1 : bcs[Key(m)] \in {"pending", "init"}
      /\ bdpc = "P2821" => bcs[Key(bpi)] = "init"
      /\ bdpc = "P2357" => bcs[Key(bpi)] = "pending"
      /\ spi \in 1 .. Len(SR) + 1
  BY <1>1, <1>2 DEF FPRel
<1>f. /\ Len(BR) \in Nat /\ kept \subseteq Nat /\ KI \subseteq Ids \ {Root}
      /\ \A i \in Ids : sg[i] \in Ids
      /\ BR[bpi][1][2] = bpi /\ BR[bpi][2][1] = "$" /\ Key(bpi) \in Ids \ {Root}
      /\ \A k \in 1 .. Len(BR) : Key(k) \in Ids
  BY <1>1, RowFacts DEF RowP
<1>d. /\ DOMAIN bcs = Ids /\ DOMAIN brefs = Ids /\ \A i \in Ids : B!IsList(brefs[i])
      /\ bown = Root
  BY <1>0, Facts DEF B!RA, B!RI
<1>k. B!FK = Key(bpi) BY <1>3 DEF B!FK, Key
<1>4. /\ bprow' = bprow
      /\ bdpc = "P6542" => bdpc' = "P2672" /\ UNCHANGED <<brefs, bcs, bpi>>
      /\ bdpc = "P2672" => /\ bdpc' = "P2695" /\ UNCHANGED <<brefs, bpi>>
                           /\ bcs' = [bcs EXCEPT ![Key(bpi)] = IF bcs[Key(bpi)] = "none" THEN "pending" ELSE bcs[Key(bpi)]]
      /\ bdpc = "P2695" => /\ UNCHANGED <<brefs, bpi>>
                           /\ bcs[Key(bpi)] \in {"resolved", "init", "pending"}
                           /\ bcs[Key(bpi)] = "pending" => bdpc' = "P2357" /\ bcs' = bcs
                           /\ bcs[Key(bpi)] # "pending" =>
                                /\ bdpc' = "P2821" /\ DOMAIN bcs' = DOMAIN bcs /\ bcs'[Key(bpi)] = "init"
                                /\ \A j \in DOMAIN bcs \ {Key(bpi)} : bcs'[j] = bcs[j]
      /\ bdpc = "P2821" => bdpc' = "P6542" /\ bpi' = bpi + 1 /\ UNCHANGED <<brefs, bcs>>
      /\ bdpc = "P2357" =>
           /\ bdpc' = "P6542" /\ bpi' = bpi + 1 /\ bcs' = bcs
           /\ brefs' = [brefs EXCEPT ![Key(bpi)] = Append(@, [h |-> bown, e |-> bfe, s |-> BR[bpi][1]])]
  <2>1. bpi \in Nat /\ Len(bprow) \in Nat /\ bpi <= Len(bprow) BY <1>1, <1>3, <1>f
  <2>2. bdpc # "P6542" => B!FK \in DOMAIN bcs BY <1>k, <1>f, <1>d
  <2>3. bprow[bpi][2][1] = "$" BY <1>3, <1>f
  <2>. QED BY <1>0, <2>1, <2>2, <2>3, <1>k, <1>3, Inst, B!FieldStep, Facts
\* A removed field of a kept key follows its kept first field, so the key
\* is no longer none or resolved.
<1>c. Key(bpi) \in KI => bcs[Key(bpi)] \in {"pending", "init"}
  <2>. SUFFICES ASSUME Key(bpi) \in KI PROVE bcs[Key(bpi)] \in {"pending", "init"} OBVIOUS
  <2>1. \E m \in kept : m <= bpi /\ Key(m) = Key(bpi) BY <1>1 DEF RowP
  <2>2. ASSUME NEW m \in kept, m <= bpi, Key(m) = Key(bpi) PROVE bcs[Key(bpi)] \in {"pending", "init"}
    <3>1. m \in 1 .. bpi - 1 BY <2>2, <1>1, <1>f DEF RowP
    <3>. QED BY <2>2, <3>1, <1>3
  <2>. QED BY <2>1, <2>2
<1>t. \A m \in 1 .. bpi - 1 : Key(m) = Key(bpi) => bcs[Key(bpi)] \in {"pending", "init"} BY <1>3
<1>p. \A m \in kept : m < bpi + 1 <=> m < bpi BY <1>1, <1>f
<1>r. bpi + 1 \in 1 .. Len(BR) + 1 BY <1>1, <1>f
<1>5. CASE bdpc = "P6542"
  <2>1. bdpc' = "P2672" /\ UNCHANGED <<brefs, bcs, bpi, bprow>> BY <1>4, <1>5
  <2>. QED BY <2>1, <1>0, <1>1, <1>3 DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
<1>6. CASE bdpc = "P2672"
  <2>1. /\ bdpc' = "P2695" /\ UNCHANGED <<brefs, bpi, bprow>>
        /\ bcs' = [bcs EXCEPT ![Key(bpi)] = IF bcs[Key(bpi)] = "none" THEN "pending" ELSE bcs[Key(bpi)]]
    BY <1>4, <1>6
  <2>2. \A i \in Ids : (i = Key(bpi) => bcs[i] \in {"pending", "init"}) => bcs'[i] = bcs[i]
    BY <2>1, <1>d
  <2>3. \A i \in KI : bcs'[i] = bcs[i] BY <2>2, <1>c, <1>f
  <2>4. \A m \in 1 .. bpi - 1 : bcs'[Key(m)] \in {"pending", "init"}
    <3>. SUFFICES ASSUME NEW m \in 1 .. bpi - 1 PROVE bcs'[Key(m)] \in {"pending", "init"} OBVIOUS
    <3>1. Key(m) \in Ids /\ bcs[Key(m)] \in {"pending", "init"} BY <1>1, <1>3, <1>f
    <3>. QED BY <3>1, <2>2
  <2>. QED BY <2>1, <2>3, <2>4, <1>0, <1>1, <1>3 DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
<1>7. CASE bdpc = "P2695"
  <2>1. UNCHANGED <<brefs, bpi, bprow>> BY <1>4, <1>7
  <2>2. CASE bcs[Key(bpi)] = "pending"
    <3>1. bdpc' = "P2357" /\ bcs' = bcs BY <1>4, <1>7, <2>2
    <3>. QED BY <3>1, <2>1, <2>2, <1>0, <1>1, <1>3 DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
  <2>3. CASE bcs[Key(bpi)] # "pending"
    <3>1. /\ bdpc' = "P2821" /\ DOMAIN bcs' = Ids /\ bcs'[Key(bpi)] = "init"
          /\ \A j \in Ids \ {Key(bpi)} : bcs'[j] = bcs[j]
      BY <1>4, <1>7, <2>3, <1>d
    <3>2. \A i \in Ids : (i = Key(bpi) => bcs[i] \in {"pending", "init"}) => bcs'[i] = bcs[i]
      BY <3>1, <2>3
    <3>3. \A i \in KI : bcs'[i] = bcs[i] BY <3>2, <1>c, <1>f
    <3>4. \A m \in 1 .. bpi - 1 : bcs'[Key(m)] \in {"pending", "init"}
      <4>. SUFFICES ASSUME NEW m \in 1 .. bpi - 1 PROVE bcs'[Key(m)] \in {"pending", "init"} OBVIOUS
      <4>1. Key(m) \in Ids /\ bcs[Key(m)] \in {"pending", "init"} BY <1>1, <1>3, <1>f
      <4>. QED BY <4>1, <3>2
    <3>. QED BY <3>1, <3>3, <3>4, <2>1, <1>0, <1>1, <1>3 DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
  <2>. QED BY <2>2, <2>3
<1>8. CASE bdpc = "P2821"
  <2>1. bdpc' = "P6542" /\ bpi' = bpi + 1 /\ UNCHANGED <<brefs, bcs, bprow>> BY <1>4, <1>8
  <2>2. \A m \in 1 .. bpi : bcs[Key(m)] \in {"pending", "init"} BY <1>3, <1>8, <1>1, <1>f
  <2>3. (IF bpi + 1 \in kept THEN sdpc = "P6542" ELSE sdpc = "P6542") BY <1>3
  <2>. QED BY <2>1, <2>2, <2>3, <1>0, <1>p, <1>r, <1>3 DEF PInv, Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
<1>9. CASE bdpc = "P2357"
  <2>0. DEFINE x == [h |-> bown, e |-> bfe, s |-> BR[bpi][1]]
  <2>1. /\ bdpc' = "P6542" /\ bpi' = bpi + 1 /\ bcs' = bcs /\ bprow' = bprow
        /\ brefs' = [brefs EXCEPT ![Key(bpi)] = Append(brefs[Key(bpi)], x)]
    BY <1>4, <1>9
  <2>2. KC(Append(brefs[Key(bpi)], x)) = KC(brefs[Key(bpi)])
    <3>1. x.s[2] \notin kept BY <1>1, <1>f
    <3>2. B!IsList(brefs[Key(bpi)]) BY <1>d, <1>f
    <3>3. KC(Append(brefs[Key(bpi)], x)) = KC(brefs[Key(bpi)]) + (IF x.h = Root /\ x.s[2] \in kept THEN 1 ELSE 0)
      BY <3>2, KCAppend
    <3>4. KC(brefs[Key(bpi)]) \in Nat BY <3>2, KCBound
    <3>. QED BY <3>1, <3>3, <3>4
  <2>3. \A i \in Ids : KC(brefs'[i]) = KC(brefs[i]) BY <2>1, <2>2, <1>d, <1>f
  <2>4. PL' /\ RemZ' BY <2>3, <1>0 DEF PInv, PL, RemZ
  <2>5. \A m \in 1 .. bpi : bcs[Key(m)] \in {"pending", "init"} BY <1>3, <1>9, <1>1, <1>f
  <2>6. SlotProj'
    <3>1. \A i \in KI : \A k \in kept : AtSlot(brefs'[i], k) <=> AtSlot(brefs[i], k)
      <4>. SUFFICES ASSUME NEW i \in KI, NEW k \in kept
           PROVE AtSlot(brefs'[i], k) <=> AtSlot(brefs[i], k) OBVIOUS
      <4>1. CASE i = Key(bpi)
        <5>1. x.s # <<"f", k>> BY <1>1, <1>f
        <5>2. B!IsList(brefs[i]) /\ brefs'[i] = Append(brefs[i], x)
          BY <4>1, <2>1, <1>d, <1>f
        <5>. QED BY <5>1, <5>2, SlotAppend
      <4>2. CASE i # Key(bpi) BY <4>2, <2>1, <1>d, <1>f
      <4>. QED BY <4>1, <4>2
    <3>. QED BY <3>1, <1>0 DEF PInv, SlotProj
  <2>. QED BY <2>1, <2>4, <2>5, <2>6, <1>0, <1>p, <1>r, <1>3 DEF PInv, Rest, CsK, FPRel, FP
<1>. QED BY <1>5, <1>6, <1>7, <1>8, <1>9 DEF FP

\* Both runs at a kept field, or both at the end of the parse.
LEMMA JField ==
  ASSUME RowP, PInv, LP, Joint, bdpc \in FP
  PROVE  Rest'
<1>0. /\ B!RA /\ B!RI /\ B!IDP /\ B!ClientStep /\ Sm!RA /\ Sm!RI /\ Sm!IDP /\ Sm!ClientStep
      /\ JOK /\ FPRel /\ CsK /\ PL /\ RemZ /\ SlotProj
  BY DEF PInv, LP, Joint
<1>1. bpi \in kept \/ bpi > Len(BR) BY <1>0 DEF JOK, FP
<1>2. /\ bprow = BR /\ sprow = SR
      /\ bpi \in 1 .. Len(BR) + 1 /\ spi \in 1 .. Len(SR) + 1
      /\ bdpc # "P6542" => bpi <= Len(BR)
      /\ \A m \in kept : m < bpi <=> pos[m] < spi
      /\ IF bpi \in kept THEN sdpc = bdpc ELSE sdpc = "P6542"
      /\ \A m \in 1 .. bpi - 1 : bcs[Key(m)] \in {"pending", "init"}
      /\ bdpc = "P2821" => bcs[Key(bpi)] = "init"
      /\ bdpc = "P2357" => bcs[Key(bpi)] = "pending"
  BY <1>0 DEF FPRel
<1>f. /\ Len(BR) \in Nat /\ Len(SR) \in Nat /\ kept \subseteq Nat /\ KI \subseteq Ids \ {Root}
      /\ \A i \in Ids : sg[i] \in Ids
      /\ \A k \in kept : Key(k) \in KI
      /\ \A k \in 1 .. Len(BR) : Key(k) \in Ids
  BY RowFacts DEF RowP
<1>d. /\ DOMAIN bcs = Ids /\ DOMAIN brefs = Ids /\ \A i \in Ids : B!IsList(brefs[i])
      /\ DOMAIN scs = Ids /\ DOMAIN srefs = Ids /\ \A i \in Ids : Sm!IsList(srefs[i])
      /\ bown = Root /\ sown = Root
  <2>1. sdpc \in FP BY DEF PInv
  <2>2. DOMAIN bcs = Ids /\ DOMAIN brefs = Ids /\ \A i \in Ids : B!IsList(brefs[i])
        /\ DOMAIN scs = Ids /\ DOMAIN srefs = Ids /\ \A i \in Ids : Sm!IsList(srefs[i])
    BY <1>0, Facts DEF B!RA, Sm!RA
  <2>3. bown = Root BY <1>0, Facts DEF B!RI
  <2>4. sown = Root BY <2>1, <1>0, Facts DEF Sm!RI
  <2>. QED BY <2>2, <2>3, <2>4 DEF Root, Ids
<1>s. \A i, j \in Ids : i # j => sg[i] # sg[j] BY DEF RowP
\* The end of the parse.
<1>3. CASE bpi > Len(BR)
  <2>1. bdpc = "P6542" /\ bpi \notin kept /\ sdpc = "P6542" BY <1>3, <1>2, <1>f DEF RowP
  <2>2. spi > Len(SR) BY <1>3, <1>2, <1>f, PosEnd
  <2>3. bdpc' = "P1237" /\ UNCHANGED <<brefs, bcs>>
    <3>1. bpi \in Nat /\ Len(bprow) \in Nat /\ bpi > Len(bprow) BY <1>3, <1>2, <1>f
    <3>. QED BY <3>1, <2>1, <1>0, Inst, B!FieldStep, Facts
  <2>4. sdpc' = "P1237" /\ UNCHANGED <<srefs, scs>>
    <3>1. spi \in Nat /\ Len(sprow) \in Nat /\ spi > Len(sprow) BY <2>2, <1>2, <1>f
    <3>. QED BY <3>1, <2>1, <1>0, Inst, Sm!FieldStep, Facts
  <2>. QED BY <2>3, <2>4, <1>0, RestNoFP DEF PL, RemZ, CsK, SlotProj, FP
\* A kept field: both runs take the same statement on the same key.
<1>4. CASE bpi \in kept
  <2>0. DEFINE bk == Key(bpi)
               sk == SR[spi][2][2]
  <2>1. /\ sdpc = bdpc /\ spi = pos[bpi] /\ bpi \in 1 .. Len(BR) /\ spi \in 1 .. Len(SR)
        /\ bk \in KI /\ sk = sg[bk] /\ SR[spi][2][1] = "$" /\ BR[bpi][2][1] = "$"
        /\ BR[bpi][1][2] = bpi
    <3>1. sdpc = bdpc BY <1>4, <1>2
    <3>2. spi = pos[bpi] BY <1>4, <1>2, PosAt
    <3>3. bpi \in 1 .. Len(BR) /\ pos[bpi] \in 1 .. Len(SR) BY <1>4 DEF RowP
    <3>4. bk \in KI BY <1>4, <1>f
    <3>5. SR[pos[bpi]][2][1] = "$" /\ SR[pos[bpi]][2][2] = sg[bk] BY <1>4 DEF RowP
    <3>6. BR[bpi][2][1] = "$" /\ BR[bpi][1][2] = bpi BY <3>3 DEF RowP
    <3>. QED BY <3>1, <3>2, <3>3, <3>4, <3>5, <3>6
  <2>2. /\ bk \in Ids /\ sk \in Ids /\ Cl(scs[sk]) = Cl(bcs[bk])
        /\ \A i \in KI : i # bk => sg[i] # sk
    BY <2>1, <1>0, <1>f, <1>s DEF CsK
  <2>3. B!FK = bk /\ Sm!FK = sk BY <1>2 DEF B!FK, Sm!FK, Key
  <2>4. /\ bpi \in Nat /\ Len(bprow) \in Nat /\ bpi <= Len(bprow) /\ bprow[bpi][2][1] = "$"
        /\ spi \in Nat /\ Len(sprow) \in Nat /\ spi <= Len(sprow) /\ sprow[spi][2][1] = "$"
        /\ B!FK \in DOMAIN bcs /\ Sm!FK \in DOMAIN scs
    BY <2>1, <2>2, <2>3, <1>2, <1>d, <1>f
  <2>b. /\ bprow' = bprow
        /\ bdpc = "P6542" => bdpc' = "P2672" /\ UNCHANGED <<brefs, bcs, bpi>>
        /\ bdpc = "P2672" => /\ bdpc' = "P2695" /\ UNCHANGED <<brefs, bpi>>
                             /\ bcs' = [bcs EXCEPT ![bk] = IF bcs[bk] = "none" THEN "pending" ELSE bcs[bk]]
        /\ bdpc = "P2695" => /\ UNCHANGED <<brefs, bpi>>
                             /\ bcs[bk] \in {"resolved", "init", "pending"}
                             /\ bcs[bk] = "pending" => bdpc' = "P2357" /\ bcs' = bcs
                             /\ bcs[bk] # "pending" =>
                                  /\ bdpc' = "P2821" /\ DOMAIN bcs' = DOMAIN bcs /\ bcs'[bk] = "init"
                                  /\ \A j \in DOMAIN bcs \ {bk} : bcs'[j] = bcs[j]
        /\ bdpc = "P2821" => bdpc' = "P6542" /\ bpi' = bpi + 1 /\ UNCHANGED <<brefs, bcs>>
        /\ bdpc = "P2357" =>
             /\ bdpc' = "P6542" /\ bpi' = bpi + 1 /\ bcs' = bcs
             /\ brefs' = [brefs EXCEPT ![bk] = Append(@, [h |-> bown, e |-> bfe, s |-> BR[bpi][1]])]
    BY <2>3, <2>4, <1>0, <1>2, Inst, B!FieldStep, Facts
  <2>s. /\ sprow' = sprow
        /\ sdpc = "P6542" => sdpc' = "P2672" /\ UNCHANGED <<srefs, scs, spi>>
        /\ sdpc = "P2672" => /\ sdpc' = "P2695" /\ UNCHANGED <<srefs, spi>>
                             /\ scs' = [scs EXCEPT ![sk] = IF scs[sk] = "none" THEN "pending" ELSE scs[sk]]
        /\ sdpc = "P2695" => /\ UNCHANGED <<srefs, spi>>
                             /\ scs[sk] \in {"resolved", "init", "pending"}
                             /\ scs[sk] = "pending" => sdpc' = "P2357" /\ scs' = scs
                             /\ scs[sk] # "pending" =>
                                  /\ sdpc' = "P2821" /\ DOMAIN scs' = DOMAIN scs /\ scs'[sk] = "init"
                                  /\ \A j \in DOMAIN scs \ {sk} : scs'[j] = scs[j]
        /\ sdpc = "P2821" => sdpc' = "P6542" /\ spi' = spi + 1 /\ UNCHANGED <<srefs, scs>>
        /\ sdpc = "P2357" =>
             /\ sdpc' = "P6542" /\ spi' = spi + 1 /\ scs' = scs
             /\ srefs' = [srefs EXCEPT ![sk] = Append(@, [h |-> sown, e |-> sfe, s |-> SR[spi][1]])]
    BY <2>3, <2>4, <2>1, <1>0, <1>2, Inst, Sm!FieldStep, Facts
  <2>p. /\ \A m \in kept : m < bpi + 1 <=> pos[m] < spi + 1
        /\ bpi + 1 \in 1 .. Len(BR) + 1 /\ spi + 1 \in 1 .. Len(SR) + 1
    BY <2>1, <1>4, PosNext, <1>f
  <2>t. \A m \in 1 .. bpi - 1 : Key(m) = bk => bcs[bk] \in {"pending", "init"} BY <1>2
  <2>5. CASE bdpc = "P6542"
    <3>1. bdpc' = "P2672" /\ sdpc' = "P2672" /\ UNCHANGED <<brefs, bcs, bpi, bprow, srefs, scs, spi, sprow>>
      BY <2>5, <2>b, <2>s, <2>1
    <3>. QED BY <3>1, <2>1, <1>0, <1>2, <1>4 DEF Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
  <2>6. CASE bdpc = "P2672"
    <3>1. /\ bdpc' = "P2695" /\ sdpc' = "P2695"
          /\ UNCHANGED <<brefs, bpi, bprow, srefs, spi, sprow>>
          /\ bcs' = [bcs EXCEPT ![bk] = IF bcs[bk] = "none" THEN "pending" ELSE bcs[bk]]
          /\ scs' = [scs EXCEPT ![sk] = IF scs[sk] = "none" THEN "pending" ELSE scs[sk]]
      BY <2>6, <2>b, <2>s, <2>1
    <3>2. CsK'
      <4>. SUFFICES ASSUME NEW i \in KI PROVE Cl(scs'[sg[i]]) = Cl(bcs'[i]) BY DEF CsK
      <4>1. CASE i = bk
        <5>1. scs'[sg[i]] = (IF scs[sk] = "none" THEN "pending" ELSE scs[sk])
              /\ bcs'[i] = (IF bcs[bk] = "none" THEN "pending" ELSE bcs[bk])
          BY <4>1, <3>1, <2>1, <2>2, <1>d
        <5>. QED BY <5>1, <2>2 DEF Cl
      <4>2. CASE i # bk
        <5>1. bcs'[i] = bcs[i] /\ scs'[sg[i]] = scs[sg[i]] BY <4>2, <3>1, <2>2, <1>d, <1>f
        <5>. QED BY <5>1, <1>0 DEF CsK
      <4>. QED BY <4>1, <4>2
    <3>3. \A m \in 1 .. bpi - 1 : bcs'[Key(m)] \in {"pending", "init"}
      <4>. SUFFICES ASSUME NEW m \in 1 .. bpi - 1 PROVE bcs'[Key(m)] \in {"pending", "init"} OBVIOUS
      <4>1. Key(m) \in Ids /\ bcs[Key(m)] \in {"pending", "init"} BY <2>1, <1>2, <1>f
      <4>. QED BY <4>1, <3>1, <1>d
    <3>. QED BY <3>1, <3>2, <3>3, <2>1, <1>0, <1>2, <1>4 DEF Rest, PL, RemZ, SlotProj, FPRel, FP
  <2>7. CASE bdpc = "P2695"
    <3>0. /\ bcs[bk] \in {"resolved", "init", "pending"} /\ scs[sk] \in {"resolved", "init", "pending"}
          /\ (bcs[bk] = "pending") = (scs[sk] = "pending")
          /\ UNCHANGED <<brefs, bpi, bprow, srefs, spi, sprow>>
      BY <2>7, <2>b, <2>s, <2>1, <2>2, ClStep
    <3>1. CASE bcs[bk] = "pending"
      <4>1. bdpc' = "P2357" /\ sdpc' = "P2357" /\ bcs' = bcs /\ scs' = scs
        BY <3>1, <3>0, <2>7, <2>b, <2>s, <2>1
      <4>. QED BY <4>1, <3>0, <3>1, <2>1, <1>0, <1>2, <1>4 DEF Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
    <3>2. CASE bcs[bk] # "pending"
      <4>1. /\ bdpc' = "P2821" /\ sdpc' = "P2821"
            /\ bcs'[bk] = "init" /\ scs'[sk] = "init"
            /\ \A j \in Ids \ {bk} : bcs'[j] = bcs[j]
            /\ \A j \in Ids \ {sk} : scs'[j] = scs[j]
        BY <3>2, <3>0, <2>7, <2>b, <2>s, <2>1, <1>d
      <4>2. CsK'
        <5>. SUFFICES ASSUME NEW i \in KI PROVE Cl(scs'[sg[i]]) = Cl(bcs'[i]) BY DEF CsK
        <5>1. CASE i = bk BY <5>1, <4>1, <2>1, <2>2 DEF Cl
        <5>2. CASE i # bk
          <6>1. bcs'[i] = bcs[i] /\ scs'[sg[i]] = scs[sg[i]] BY <5>2, <4>1, <2>2, <1>f
          <6>. QED BY <6>1, <1>0 DEF CsK
        <5>. QED BY <5>1, <5>2
      <4>3. \A m \in 1 .. bpi - 1 : bcs'[Key(m)] \in {"pending", "init"}
        <5>. SUFFICES ASSUME NEW m \in 1 .. bpi - 1 PROVE bcs'[Key(m)] \in {"pending", "init"} OBVIOUS
        <5>1. Key(m) \in Ids /\ bcs[Key(m)] \in {"pending", "init"} BY <2>1, <1>2, <1>f
        <5>. QED BY <5>1, <4>1
      <4>. QED BY <4>1, <4>2, <4>3, <3>0, <2>1, <1>0, <1>2, <1>4 DEF Rest, PL, RemZ, SlotProj, FPRel, FP
    <3>. QED BY <3>1, <3>2
  <2>8. CASE bdpc = "P2821"
    <3>1. /\ bdpc' = "P6542" /\ sdpc' = "P6542" /\ bpi' = bpi + 1 /\ spi' = spi + 1
          /\ UNCHANGED <<brefs, bcs, bprow, srefs, scs, sprow>>
      BY <2>8, <2>b, <2>s, <2>1
    <3>2. \A m \in 1 .. bpi : bcs[Key(m)] \in {"pending", "init"} BY <2>8, <1>2, <2>1, <1>f
    <3>3. (IF bpi + 1 \in kept THEN sdpc' = bdpc' ELSE sdpc' = "P6542") BY <3>1
    <3>. QED BY <3>1, <3>2, <3>3, <2>p, <1>0, <1>2 DEF Rest, PL, RemZ, CsK, SlotProj, FPRel, FP
  <2>9. CASE bdpc = "P2357"
    <3>0. DEFINE xb == [h |-> bown, e |-> bfe, s |-> BR[bpi][1]]
                 xs == [h |-> sown, e |-> sfe, s |-> SR[spi][1]]
    <3>1. /\ bdpc' = "P6542" /\ sdpc' = "P6542" /\ bpi' = bpi + 1 /\ spi' = spi + 1
          /\ bcs' = bcs /\ scs' = scs /\ bprow' = bprow /\ sprow' = sprow
          /\ brefs' = [brefs EXCEPT ![bk] = Append(brefs[bk], xb)]
          /\ srefs' = [srefs EXCEPT ![sk] = Append(srefs[sk], xs)]
      BY <2>9, <2>b, <2>s, <2>1
    <3>2. KC(Append(brefs[bk], xb)) = KC(brefs[bk]) + 1
      <4>1. xb.h = Root /\ xb.s[2] \in kept BY <1>d, <2>1, <1>4
      <4>2. B!IsList(brefs[bk]) BY <1>d, <2>2
      <4>. QED BY <4>1, <4>2, KCAppend
    <3>3. Sm!RootCount(Append(srefs[sk], xs)) = Sm!RootCount(srefs[sk]) + 1
      <4>1. xs.h = Sm!Root BY <1>d, Facts
      <4>2. Sm!IsList(srefs[sk]) BY <1>d, <2>2
      <4>. QED BY <4>1, <4>2, Inst, Sm!AppendC
    <3>4. PL'
      <4>. SUFFICES ASSUME NEW i \in Ids PROVE Sm!RootCount(srefs'[sg[i]]) = KC(brefs'[i]) BY DEF PL
      <4>1. CASE i = bk
        <5>1. srefs'[sg[i]] = Append(srefs[sk], xs) /\ brefs'[i] = Append(brefs[bk], xb)
          BY <4>1, <3>1, <2>1, <2>2, <1>d
        <5>2. Sm!RootCount(srefs[sk]) = KC(brefs[bk]) BY <4>1, <2>1, <2>2, <1>0 DEF PL
        <5>. QED BY <5>1, <5>2, <3>2, <3>3
      <4>2. CASE i # bk
        <5>1. sg[i] # sk BY <4>2, <2>1, <2>2, <1>s
        <5>2. brefs'[i] = brefs[i] /\ srefs'[sg[i]] = srefs[sg[i]] BY <5>1, <4>2, <3>1, <1>d, <1>f
        <5>. QED BY <5>2, <1>0 DEF PL
      <4>. QED BY <4>1, <4>2
    <3>5. RemZ'
      <4>. SUFFICES ASSUME NEW i \in Ids \ KI PROVE KC(brefs'[i]) = 0 BY DEF RemZ
      <4>1. i # bk /\ brefs'[i] = brefs[i] BY <3>1, <2>1, <2>2, <1>d
      <4>. QED BY <4>1, <1>0 DEF RemZ
    <3>6. \A m \in 1 .. bpi : bcs[Key(m)] \in {"pending", "init"} BY <2>9, <1>2, <2>1, <1>f
    <3>7. (IF bpi + 1 \in kept THEN sdpc' = bdpc' ELSE sdpc' = "P6542") BY <3>1
    <3>8. SlotProj'
      <4>. SUFFICES ASSUME NEW i \in KI, NEW k \in kept
           PROVE AtSlot(brefs'[i], k) <=> AtSlot(srefs'[sg[i]], pos[k]) BY DEF SlotProj
      <4>0. AtSlot(brefs[i], k) <=> AtSlot(srefs[sg[i]], pos[k]) BY <1>0 DEF SlotProj
      <4>1. CASE i = bk
        <5>1. brefs'[i] = Append(brefs[i], xb) /\ srefs'[sg[i]] = Append(srefs[sg[i]], xs)
          BY <4>1, <3>1, <2>1, <2>2, <1>d
        <5>2. xb.h = Root /\ xs.h = Root /\ xb.s = <<"f", bpi>> /\ xs.s = <<"f", pos[bpi]>>
          BY <1>d, <1>4, <2>1 DEF RowP
        <5>3. k = bpi <=> pos[k] = pos[bpi] BY <1>4 DEF RowP
        <5>4. /\ AtSlot(brefs'[i], k) <=> AtSlot(brefs[i], k) \/ bpi = k
              /\ AtSlot(srefs'[sg[i]], pos[k]) <=> AtSlot(srefs[sg[i]], pos[k]) \/ pos[bpi] = pos[k]
          <6>1. B!IsList(brefs[i]) /\ B!IsList(srefs[sg[i]]) BY <1>d, <1>f, SameC
          <6>. QED BY <6>1, <5>1, <5>2, SlotAppend
        <5>. QED BY <4>0, <5>3, <5>4
      <4>2. CASE i # bk
        <5>1. sg[i] # sk BY <4>2, <2>1, <2>2
        <5>. QED BY <5>1, <4>2, <3>1, <1>d, <1>f, <4>0
      <4>. QED BY <4>1, <4>2
    <3>. QED BY <3>1, <3>4, <3>5, <3>6, <3>7, <3>8, <2>p, <1>0, <1>2 DEF Rest, CsK, FPRel, FP
  <2>. QED BY <2>5, <2>6, <2>7, <2>8, <2>9, <1>0 DEF FP
<1>. QED BY <1>1, <1>3, <1>4

\* Both runs enter the parse of their root row.
LEMMA JEnter ==
  ASSUME RowP, PInv, LP, Joint, bdpc = "P1344", sdpc = "P1344"
  PROVE  Rest'
<1>0. /\ B!RA /\ B!RI /\ B!RP /\ B!ClientStep /\ Sm!RA /\ Sm!RI /\ Sm!RP /\ Sm!ClientStep
      /\ bprow = BR /\ sprow = SR
  BY DEF PInv, LP, Joint
<1>1. /\ brefs' = brefs /\ \A i \in Ids \ {Root} : bcs'[i] = bcs[i]
      /\ bdpc' = "P6542" /\ bpi' = 1 /\ bprow' = bprow
  BY <1>0, Inst, B!RootKeeps, Facts
<1>2. /\ srefs' = srefs /\ \A i \in Ids \ {Root} : scs'[i] = scs[i]
      /\ sdpc' = "P6542" /\ spi' = 1 /\ sprow' = sprow
  BY <1>0, Inst, Sm!RootKeeps, Facts
<1>f. /\ Len(BR) \in Nat /\ Len(SR) \in Nat /\ KI \subseteq Ids \ {Root}
      /\ \A i \in KI : sg[i] \in Ids \ {Root}
      /\ kept \subseteq 1 .. Len(BR) /\ pos \in [kept -> 1 .. Len(SR)]
  BY RowFacts DEF RowP
<1>3. CsK' BY <1>1, <1>2, <1>f DEF PInv, CsK
<1>4. FPRel'
  <2>1. \A m \in kept : ~(m < 1) /\ ~(pos[m] < 1) BY <1>f
  <2>2. (IF 1 \in kept THEN sdpc' = bdpc' ELSE sdpc' = "P6542") BY <1>1, <1>2
  <2>. QED BY <1>0, <1>1, <1>2, <1>f, <2>1, <2>2 DEF FPRel
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF PInv, Rest, PL, RemZ, SlotProj, FP

\* Both runs enter a kept import row of the same key.
LEMMA JImp ==
  ASSUME RowP, PInv, LP, Joint, bdpc = "start", sdpc = "start", bdlab = "imp", sdlab = "imp",
         bdrid \in KI, sdrid = sg[bdrid]
  PROVE  Rest'
<1>0. /\ B!RA /\ B!ClientStep /\ Sm!RA /\ Sm!ClientStep /\ CsK
  BY DEF PInv, Joint
<1>f. /\ KI \subseteq Ids \ {Root} /\ \A i \in Ids : sg[i] \in Ids
      /\ \A i, j \in Ids : i # j => sg[i] # sg[j]
  BY RowFacts DEF RowP
<1>d. DOMAIN bcs = Ids /\ DOMAIN scs = Ids BY <1>0, Facts DEF B!RA, Sm!RA
<1>1. /\ brefs' = brefs
      /\ bcs[bdrid] = "none" => bcs' = [bcs EXCEPT ![bdrid] = "resolved"] /\ bdpc' = "ret"
      /\ bcs[bdrid] # "none" => bcs' = bcs /\ bdpc' = "wake"
  BY <1>0, Inst, B!ImpKeeps
<1>2. /\ srefs' = srefs
      /\ scs[sdrid] = "none" => scs' = [scs EXCEPT ![sdrid] = "resolved"] /\ sdpc' = "ret"
      /\ scs[sdrid] # "none" => scs' = scs /\ sdpc' = "wake"
  BY <1>0, Inst, Sm!ImpKeeps
<1>3. (bcs[bdrid] = "none") = (scs[sdrid] = "none") BY <1>0, ClStep DEF CsK
<1>4. CsK'
  <2>. SUFFICES ASSUME NEW i \in KI PROVE Cl(scs'[sg[i]]) = Cl(bcs'[i]) BY DEF CsK
  <2>1. CASE bcs[bdrid] = "none"
    <3>1. CASE i = bdrid BY <2>1, <3>1, <1>1, <1>2, <1>3, <1>d, <1>f DEF Cl
    <3>2. CASE i # bdrid
      <4>1. sg[i] # sdrid BY <3>2, <1>f
      <4>. QED BY <2>1, <3>2, <4>1, <1>1, <1>2, <1>3, <1>d, <1>f, <1>0 DEF CsK
    <3>. QED BY <3>1, <3>2
  <2>2. CASE bcs[bdrid] # "none" BY <2>2, <1>1, <1>2, <1>3, <1>0 DEF CsK
  <2>. QED BY <2>1, <2>2
<1>5. bdpc' \notin FP /\ sdpc' \notin FP BY <1>1, <1>2, <1>3 DEF FP
<1>. QED BY <1>1, <1>2, <1>4, <1>5, RestNoFP DEF PInv, PL, RemZ, SlotProj

\* Both runs return from the wake of a kept key.
LEMMA JRet ==
  ASSUME RowP, PInv, LP, Joint, bdpc = "wake", sdpc = "wake", brpc = "done", srpc = "done",
         bdrid \in KI, sdrid = sg[bdrid]
  PROVE  Rest'
<1>0. /\ B!RA /\ B!ClientStep /\ Sm!RA /\ Sm!ClientStep /\ CsK /\ PL /\ RemZ /\ SlotProj
  BY DEF PInv, Joint
<1>f. /\ KI \subseteq Ids \ {Root} /\ \A i \in Ids : sg[i] \in Ids
      /\ \A i \in KI : sg[i] \in Ids \ {Root}
      /\ \A i, j \in Ids : i # j => sg[i] # sg[j]
  BY RowFacts DEF RowP
<1>d. DOMAIN brefs = Ids /\ DOMAIN srefs = Ids BY <1>0, Facts DEF B!RA, Sm!RA
<1>1. /\ brefs' = [brefs EXCEPT ![bdrid] = <<>>]
      /\ \A i \in Ids \ {bdrid, Root} : bcs'[i] = bcs[i]
      /\ bcs'[bdrid] \in {"init", "resolved"} /\ bdpc' = "ret"
  BY <1>0, Inst, B!RetKeeps, Facts
<1>2. /\ srefs' = [srefs EXCEPT ![sdrid] = <<>>]
      /\ \A i \in Ids \ {sdrid, Root} : scs'[i] = scs[i]
      /\ scs'[sdrid] \in {"init", "resolved"} /\ sdpc' = "ret"
  BY <1>0, Inst, Sm!RetKeeps, Facts
<1>e. Sm!RootCount(<<>>) = 0 /\ KC(<<>>) = 0 BY Inst, Sm!EmptyList, KCEmpty
<1>3. PL'
  <2>. SUFFICES ASSUME NEW i \in Ids PROVE Sm!RootCount(srefs'[sg[i]]) = KC(brefs'[i]) BY DEF PL
  <2>1. CASE i = bdrid BY <2>1, <1>1, <1>2, <1>d, <1>e, <1>f
  <2>2. CASE i # bdrid
    <3>1. sg[i] # sdrid BY <2>2, <1>f
    <3>. QED BY <3>1, <2>2, <1>1, <1>2, <1>d, <1>f, <1>0 DEF PL
  <2>. QED BY <2>1, <2>2
<1>4. RemZ' BY <1>1, <1>d, <1>0 DEF RemZ
<1>5. CsK'
  <2>. SUFFICES ASSUME NEW i \in KI PROVE Cl(scs'[sg[i]]) = Cl(bcs'[i]) BY DEF CsK
  <2>1. CASE i = bdrid BY <2>1, <1>1, <1>2 DEF Cl
  <2>2. CASE i # bdrid
    <3>1. sg[i] # sdrid /\ sg[i] # Root /\ i # Root /\ sg[i] \in Ids /\ i \in Ids BY <2>2, <1>f
    <3>. QED BY <3>1, <2>2, <1>1, <1>2, <1>0 DEF CsK
  <2>. QED BY <2>1, <2>2
<1>6. SlotProj'
  <2>. SUFFICES ASSUME NEW i \in KI, NEW k \in kept
       PROVE AtSlot(brefs'[i], k) <=> AtSlot(srefs'[sg[i]], pos[k]) BY DEF SlotProj
  <2>1. CASE i = bdrid BY <2>1, <1>1, <1>2, <1>d, <1>f, SlotEmpty
  <2>2. CASE i # bdrid
    <3>1. sg[i] # sdrid BY <2>2, <1>f
    <3>. QED BY <3>1, <2>2, <1>1, <1>2, <1>d, <1>f, <1>0 DEF SlotProj
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, RestNoFP DEF FP

---- \* Invariance

THEOREM PStep ==
  ASSUME RowP, PInv, LP, PNext
  PROVE  PInv'
<1>0. B!RA /\ Sm!RA /\ B!RI /\ Sm!RI /\ B!IDP /\ Sm!IDP /\ B!RP /\ Sm!RP BY DEF PInv, LP
<1>1. [B!Next]_B!vars /\ [Sm!Next]_Sm!vars
  BY DEF PNext, BProd, SProd, BEdge, SEdge, BAlone, SAlone, Joint, B!Next, B!Client,
         Sm!Next, Sm!Client
<1>2. B!RA' /\ Sm!RA' /\ B!RI' /\ Sm!RI'
  BY <1>0, <1>1, Inst, B!RAStep, Sm!RAStep, B!RIStep, Sm!RIStep
<1>3. Rest'
  <2>1. CASE BProd
    <3>1. UNCHANGED <<bdpc, brefs, bcs, bpi, bprow>> BY <2>1, Inst, B!ProducerKeeps DEF BProd
    <3>2. UNCHANGED <<sdpc, srefs, scs, spi, sprow>> BY <2>1, SFrame DEF BProd
    <3>. QED BY <3>1, <3>2, RestKeep
  <2>2. CASE SProd
    <3>1. UNCHANGED <<sdpc, srefs, scs, spi, sprow>> BY <2>2, Inst, Sm!ProducerKeeps DEF SProd
    <3>2. UNCHANGED <<bdpc, brefs, bcs, bpi, bprow>> BY <2>2, BFrame DEF SProd
    <3>. QED BY <3>1, <3>2, RestKeep
  <2>3. CASE BEdge
    <3>1. UNCHANGED <<brefs, bcs>> /\ bdpc \in {"idle", "ret"} /\ bdpc' \in {"idle", "start"}
      BY <2>3, Inst, B!EdgeKeeps DEF BEdge
    <3>2. UNCHANGED <<sdpc, srefs, scs>> BY <2>3, SFrame DEF BEdge
    <3>3. sdpc \notin FP BY <3>1 DEF PInv, FP
    <3>. QED BY <3>1, <3>2, <3>3, RestNoFP DEF PInv, PL, RemZ, CsK, SlotProj, FP
  <2>4. CASE SEdge
    <3>1. UNCHANGED <<srefs, scs>> /\ sdpc \in {"idle", "ret"} /\ sdpc' \in {"idle", "start"}
      BY <2>4, Inst, Sm!EdgeKeeps DEF SEdge
    <3>2. UNCHANGED <<bdpc, brefs, bcs>> BY <2>4, BFrame DEF SEdge
    <3>3. bdpc \notin FP BY <3>1 DEF PInv, FP
    <3>. QED BY <3>1, <3>2, <3>3, RestNoFP DEF PInv, PL, RemZ, CsK, SlotProj, FP
  <2>5. CASE BAlone
    <3>1. CASE bdpc \in FP BY <2>5, <3>1, BField
    <3>2. CASE bdpc \notin FP BY <2>5, <3>2, BOutside
    <3>. QED BY <3>1, <3>2
  <2>6. CASE SAlone BY <2>6, SOutside
  <2>7. CASE Joint
    <3>1. CASE bdpc = "P1344" /\ sdpc = "P1344" BY <2>7, <3>1, JEnter
    <3>2. CASE /\ bdpc = "start" /\ sdpc = "start" /\ bdlab = "imp" /\ sdlab = "imp"
               /\ bdrid \in KI /\ sdrid = sg[bdrid]
      BY <2>7, <3>2, JImp
    <3>3. CASE /\ bdpc = "wake" /\ sdpc = "wake" /\ brpc = "done" /\ srpc = "done"
               /\ bdrid \in KI /\ sdrid = sg[bdrid]
      BY <2>7, <3>3, JRet
    <3>4. CASE bdpc \in FP BY <2>7, <3>4, JField
    <3>. QED BY <2>7, <3>1, <3>2, <3>3, <3>4 DEF Joint, JOK
  <2>. QED BY <2>1, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7 DEF PNext
<1>. QED BY <1>2, <1>3 DEF PInv, Rest

THEOREM PStutter ==
  ASSUME PInv, UNCHANGED pv
  PROVE  PInv'
<1>1. UNCHANGED B!vars /\ UNCHANGED Sm!vars BY DEF pv
<1>2. UNCHANGED B!RV /\ UNCHANGED Sm!RV
  BY <1>1 DEF B!vars, B!RV, B!clientV, B!dstate, B!dlocals, B!dwake,
              Sm!vars, Sm!RV, Sm!clientV, Sm!dstate, Sm!dlocals, Sm!dwake
<1>3. B!RA' /\ Sm!RA' BY <1>2, Inst, B!Frame, Sm!Frame DEF PInv
<1>4. B!RI' /\ Sm!RI' BY <1>1, BFrame, SFrame DEF PInv, B!RI, Sm!RI
<1>5. Rest' BY <1>1, BFrame, SFrame, RestKeep
<1>. QED BY <1>3, <1>4, <1>5 DEF PInv, Rest

\* Count and slot projection over every product run under the row premises.
\* No Q60 cutoff or finite profile is used.
THEOREM PSpecInv ==
  ASSUME RowP
  PROVE  PSpec /\ []LP => []PInv
<1>1. PInit => PInv BY PInitInv
<1>2. PInv /\ LP /\ [PNext]_pv => PInv' BY PStep, PStutter
<1>. QED BY <1>1, <1>2, PTL DEF PSpec

---- \* Consequences at a common key wake

\* Exactly RootReleaseValue!AL: the wake snapshot is the current list.
AL == \A k \in kept : AtSlot(bwl, k) <=> AtSlot(swl, pos[k])

THEOREM WakeSlotAlignment ==
  ASSUME PInv, bdpc = "wake", sdpc = "wake", bdrid \in KI, sdrid = sg[bdrid]
  PROVE AL
<1>1. bwl = brefs[bdrid] /\ swl = srefs[sdrid] BY DEF PInv, B!RA, B!WakeInv, Sm!RA, Sm!WakeInv
<1>. QED BY <1>1 DEF PInv, SlotProj, AL

\* Each Sm list holds no more root references than its Bg list: the
\* premise Proj of RootAccountLink, with IDs renamed by sg.
THEOREM ProjDerived ==
  ASSUME RowP, PInv
  PROVE  \A i \in Ids : Sm!RootCount(srefs[sg[i]]) <= B!RootCount(brefs[i])
<1>1. \A i \in Ids : B!IsList(brefs[i]) BY Facts DEF PInv, B!RA
<1>. QED BY <1>1, KCBound DEF PInv, PL

\* The removed root references on the Bg lists other than d.
RemOut(d) ==
  (B!RootCount(brefs[0]) - KC(brefs[0])) + (B!RootCount(brefs[1]) - KC(brefs[1]))
  + (B!RootCount(brefs[2]) - KC(brefs[2])) + (B!RootCount(brefs[3]) - KC(brefs[3]))
  - (B!RootCount(brefs[d]) - KC(brefs[d]))

\* At a common kept key wake, the outside count difference is the
\* removed root references on the lists not being woken.
THEOREM LinkOutR ==
  ASSUME RowP, PInv, bdpc = "wake", sdpc = "wake", bdrid \in KI, sdrid = sg[bdrid]
  PROVE  /\ boext[Root] - soext[Root] = RemOut(bdrid)
         /\ RemOut(bdrid) \in Nat
         /\ soext[Root] \in Nat /\ boext[Root] \in Nat
<1>0. B!RA /\ Sm!RA /\ PL BY DEF PInv
<1>f. /\ KI \subseteq Ids \ {Root} /\ sg \in [Ids -> Ids]
      /\ \A i, j \in Ids : i # j => sg[i] # sg[j]
  BY RowFacts DEF RowP
<1>1. /\ boext[Root] = B!ListedOf(brefs) - B!RootCount(brefs[bdrid]) /\ boext[Root] \in Nat
  BY <1>0, Inst, B!WakeOut, Facts
<1>2. /\ soext[Root] = Sm!ListedOf(srefs) - Sm!RootCount(srefs[sdrid]) /\ soext[Root] \in Nat
  BY <1>0, Inst, Sm!WakeOut, Facts
<1>3. /\ \A i \in Ids : B!RootCount(brefs[i]) \in Nat /\ \A i \in Ids : Sm!RootCount(srefs[i]) \in Nat
  BY <1>0, Inst, B!CRefs, Sm!CRefs, Facts
<1>4. \A i \in Ids : KC(brefs[i]) \in Nat /\ KC(brefs[i]) <= B!RootCount(brefs[i])
  <2>1. \A i \in Ids : B!IsList(brefs[i]) BY <1>0, Facts DEF B!RA
  <2>. QED BY <2>1, KCBound
<1>5. Sm!ListedOf(srefs)
        = Sm!RootCount(srefs[sg[0]]) + Sm!RootCount(srefs[sg[1]]) + Sm!RootCount(srefs[sg[2]]) + Sm!RootCount(srefs[sg[3]])
  <2>1. Sm!RootCount(srefs[sg[0]]) + Sm!RootCount(srefs[sg[1]]) + Sm!RootCount(srefs[sg[2]]) + Sm!RootCount(srefs[sg[3]])
          = Sm!RootCount(srefs[0]) + Sm!RootCount(srefs[1]) + Sm!RootCount(srefs[2]) + Sm!RootCount(srefs[3])
    <3>1. sg[0] \in Ids /\ sg[1] \in Ids /\ sg[2] \in Ids /\ sg[3] \in Ids BY <1>f DEF Ids
    <3>2. /\ sg[0] # sg[1] /\ sg[0] # sg[2] /\ sg[0] # sg[3] /\ sg[1] # sg[2] /\ sg[1] # sg[3]
          /\ sg[2] # sg[3]
      BY <1>f DEF Ids
    <3>. QED BY <3>1, <3>2, <1>3 DEF Ids
  <2>. QED BY <2>1 DEF Sm!ListedOf
<1>6. /\ Sm!RootCount(srefs[sg[0]]) = KC(brefs[0]) /\ Sm!RootCount(srefs[sg[1]]) = KC(brefs[1])
      /\ Sm!RootCount(srefs[sg[2]]) = KC(brefs[2]) /\ Sm!RootCount(srefs[sg[3]]) = KC(brefs[3])
      /\ Sm!RootCount(srefs[sdrid]) = KC(brefs[bdrid])
  BY <1>0, <1>f DEF PL, Ids
<1>7. bdrid \in Ids BY <1>f
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF RemOut, B!ListedOf, Ids

\* The deletion cut. At the return of a common kept key wake, while Bg still
\* owes a removed root reference on another list, Bg's root count stays
\* positive and Bg does not release the root, so it stays blocked. A
\* release of the root by Sm at that return gives different root statuses
\* at a commit point: the product must cut there (the K3 condition).
THEOREM DelCut ==
  ASSUME RowP, PInv, Joint, bdpc = "wake", sdpc = "wake", brpc = "done", srpc = "done",
         bdrid \in KI, sdrid = sg[bdrid], RemOut(bdrid) > 0
  PROVE  /\ bhdeps[Root] > 0
         /\ ~B!WakeRel(Root)
         /\ bcs'[Root] = "blocked"
         /\ Sm!WakeRel(Root) => scs'[Root] = "init"
<1>0. B!RA /\ Sm!RA /\ B!ClientStep /\ Sm!ClientStep BY DEF PInv, Joint
<1>1. /\ boext[Root] - soext[Root] = RemOut(bdrid) /\ soext[Root] \in Nat /\ boext[Root] \in Nat
  BY LinkOutR
<1>2. boext[Root] > 0 BY <1>1
<1>3. /\ boext[Root] = B!ListedOf(brefs) - B!RootCount(brefs[bdrid])
      /\ bhdeps[Root] >= boext[Root]
  BY <1>0, Inst, B!WakeOut, Facts
<1>4. bhdeps[Root] \in Int BY <1>0, Facts DEF B!RA
<1>5. bhdeps[Root] > 0 BY <1>1, <1>2, <1>3, <1>4
<1>6. ~B!WakeRel(Root)
  <2>1. bwost[Root] = "init" => boext[Root] = 0 BY <1>0, Facts DEF B!RA, B!WakeInv
  <2>. QED BY <2>1, <1>2 DEF B!WakeRel
<1>7. bcs[Root] = "blocked"
  <2>1. B!RootCount(brefs[bdrid]) \in Nat /\ B!ListedOf(brefs) \in Nat
    <3>1. \A i \in Ids : B!RootCount(brefs[i]) \in Nat /\ B!Listed \in Nat BY <1>0, Inst, B!CRefs, Facts
    <3>2. bdrid \in Ids BY RowFacts
    <3>. QED BY <3>1, <3>2 DEF B!Listed
  <2>2. B!ListedOf(brefs) > 0 BY <1>2, <1>3, <2>1
  <2>3. bcs[Root] # "blocked" => B!ListedOf(brefs) = 0 BY <1>0, Facts DEF B!RA, B!Listed
  <2>. QED BY <2>2, <2>3
<1>8. bcs'[Root] = IF B!WakeRel(Root) THEN "init" ELSE bcs[Root] BY <1>0, Inst, B!RetKeeps, Facts
<1>9. scs'[Root] = IF Sm!WakeRel(Root) THEN "init" ELSE scs[Root] BY <1>0, Inst, Sm!RetKeeps, Facts
<1>. QED BY <1>5, <1>6, <1>7, <1>8, <1>9

---- \* The row premise is satisfiable

\* RowP with its constants as parameters.
RowPOf(kp, ps, g, ki, br, sr) ==
  /\ B!IsList(br) /\ B!IsList(sr)
  /\ kp \subseteq 1 .. Len(br)
  /\ ps \in [kp -> 1 .. Len(sr)]
  /\ \A m, n \in kp : m < n => ps[m] < ps[n]
  /\ \A j \in 1 .. Len(sr) : \E m \in kp : ps[m] = j
  /\ \A k \in 1 .. Len(br) : br[k][1] = <<"f", k>> /\ br[k][2][1] = "$" /\ br[k][2][2] \in Ids \ {Root}
  /\ \A k \in kp : sr[ps[k]][1] = <<"f", ps[k]>> /\ sr[ps[k]][2][1] = "$" /\ sr[ps[k]][2][2] = g[br[k][2][2]]
  /\ ki = {br[k][2][2] : k \in kp}
  /\ \A k \in 1 .. Len(br) : br[k][2][2] \in ki => \E m \in kp : m <= k /\ br[m][2][2] = br[k][2][2]
  /\ g \in [Ids -> Ids] /\ g[Root] = Root
  /\ \A i, j \in Ids : i # j => g[i] # g[j]

LEMMA RowPIsOf == RowP = RowPOf(kept, pos, sg, KI, BR, SR)
BY DEF RowP, RowPOf, Key

\* Three fields: key IDs 2, 1, 2. The field of ID 1 is removed, so that
\* key is removed. Sm renames ID 2 to 1.
ExBR == <<<<<<"f", 1>>, <<"$", 2>>>>, <<<<"f", 2>>, <<"$", 1>>>>, <<<<"f", 3>>, <<"$", 2>>>>>>
ExSR == <<<<<<"f", 1>>, <<"$", 1>>>>, <<<<"f", 2>>, <<"$", 1>>>>>>
ExPos == [k \in {1, 3} |-> IF k = 1 THEN 1 ELSE 2]
ExSg == [i \in Ids |-> IF i = 1 THEN 2 ELSE IF i = 2 THEN 1 ELSE i]

THEOREM RowPSat == RowPOf({1, 3}, ExPos, ExSg, {2}, ExBR, ExSR)
<1>1. B!IsList(ExBR) /\ B!IsList(ExSR) /\ Len(ExBR) = 3 /\ Len(ExSR) = 2
  BY DEF B!IsList, B!LElems, ExBR, ExSR
<1>2. ExSg \in [Ids -> Ids] /\ ExSg[Root] = Root /\ \A i, j \in Ids : i # j => ExSg[i] # ExSg[j]
  BY DEF ExSg, Ids, Root
<1>3. \A k \in 1 .. 3 : ExBR[k][1] = <<"f", k>> /\ ExBR[k][2][1] = "$" /\ ExBR[k][2][2] \in Ids \ {Root}
  BY DEF ExBR, Ids, Root
<1>4. {ExBR[k][2][2] : k \in {1, 3}} = {2} BY DEF ExBR
<1>5. \A k \in {1, 3} : ExSR[ExPos[k]][1] = <<"f", ExPos[k]>> /\ ExSR[ExPos[k]][2][1] = "$" /\ ExSR[ExPos[k]][2][2] = ExSg[ExBR[k][2][2]]
  BY DEF ExSR, ExPos, ExSg, ExBR, Ids
<1>6. \A k \in 1 .. 3 : ExBR[k][2][2] \in {2} => \E m \in {1, 3} : m <= k /\ ExBR[m][2][2] = ExBR[k][2][2]
  BY DEF ExBR
<1>7. /\ ExPos \in [{1, 3} -> 1 .. 2]
      /\ \A m, n \in {1, 3} : m < n => ExPos[m] < ExPos[n]
      /\ \A j \in 1 .. 2 : \E m \in {1, 3} : ExPos[m] = j
  BY DEF ExPos
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF RowPOf
====
