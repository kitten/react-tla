---- MODULE RootReleaseValue ----
EXTENDS Integers, FiniteSets, TLAPS

\* Released values in the deletion product of two live H runs (LLP 0173
\* B11): Bg with every root field and Sm with the kept fields. The two
\* runs use the RootListProj variable layout through ReleaseValue.
\* The joint parse-end lemma is not a RootListProj step. The load needs
\* node --stack-size=30000.
\*
\* kept is the set of kept Bg fields and pos(k) the Sm field of kept
\* field k. vr renames the registry keys of Bg to those of Sm. Ren is the
\* renaming on field values: a symbol is renamed, any other value is
\* itself.
\*
\* Proved, each step with its premises: the joint return of a kept key's
\* wake keeps the retained field values related (VA) and releases the
\* same root value when both runs release, and the woken chunks then read
\* renamed keys; a Bg wake of a key with no kept root reference keeps VA;
\* the joint parse keeps the parsed kept values related (PVA) and the
\* joint parse end gives VA. RootListProj's WakeSlotAlignment supplies AL
\* at a paired wake in its conditional product. RootWakeValue supplies VR
\* for a matched kept import whose retained snapshots are framed from
\* BeginRow, with vr fixing the kept key texts as in WireMatch. The key
\* renaming at P2821 remains a premise.
\* Nothing here shows that every Bg run has a matching Sm run, or
\* completion, all IDs or Q62.
CONSTANTS Pool, NFb, NFs, kept, pos, vr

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

B == INSTANCE ReleaseValue WITH Pool <- Pool, NF <- NFb,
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
Sm == INSTANCE ReleaseValue WITH Pool <- Pool, NF <- NFs,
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


Root == 0
F(k) == <<"f", k>>
Ren(x) == IF x.k = "sym" THEN [k |-> "sym", c |-> vr[x.c]] ELSE x

KP ==
  /\ NFb \in Nat \ {0} /\ NFs \in Nat \ {0} /\ Cardinality(Pool) <= 3
  /\ kept \subseteq 1 .. NFb
  /\ pos \in [kept -> 1 .. NFs]
  /\ \A m, n \in kept : m # n => pos[m] # pos[n]

\* The retained field values of the root objects.
VA == \A k \in kept : sobj[F(pos[k])] = Ren(bobj[F(k)])
\* The parsed values of the kept fields before the Bg cursor.
PVA == \A k \in kept : k < bpi => spv[pos[k]] = Ren(bpv[k])
\* Pair alignment of the woken lists at the kept slots.
AL == \A k \in kept : B!RvListed(F(k)) <=> Sm!RvListed(F(pos[k]))
\* The two woken import rows carry renamed keys.
VR == Sm!RvC = vr[B!RvC]
\* The Bg list has no root reference at a kept slot (RootListProj RemZ).
NoKept == \A j \in DOMAIN bwl : bwl[j].h = Root => bwl[j].s[2] \notin kept

---- \* Facts

LEMMA Facts ==
  /\ B!Root = Root /\ Sm!Root = Root
  /\ B!D!NullV = [k |-> "null", c |-> 0] /\ Sm!D!NullV = [k |-> "null", c |-> 0]
  /\ \A c : B!D!SymV(c) = [k |-> "sym", c |-> c] /\ Sm!D!SymV(c) = [k |-> "sym", c |-> c]
  /\ \A k : B!RvSlot(k) = F(k) /\ Sm!RvSlot(k) = F(k)
BY DEF B!Root, Sm!Root, B!D!Root, Sm!D!Root, Root, B!D!NullV, Sm!D!NullV, B!D!A!NullV,
       Sm!D!A!NullV, B!D!SymV, Sm!D!SymV, B!RvSlot, Sm!RvSlot, F

\* The assumption of FlightScalarRunWake for each run.
LEMMA Inst ==
  ASSUME KP
  PROVE  /\ NFb \in Nat \ {0} /\ B!Cardinality(Pool) <= 3
         /\ NFs \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3
BY DEF KP, B!Cardinality, Sm!Cardinality, Cardinality

LEMMA Slots ==
  ASSUME KP
  PROVE  /\ \A k \in kept : F(k) \in B!A!Slots /\ F(pos[k]) \in Sm!A!Slots
         /\ \A k \in kept : k \in 1 .. NFb /\ pos[k] \in 1 .. NFs
BY DEF KP, F, B!A!Slots, B!A!FSlots, B!A!PSlots, Sm!A!Slots, Sm!A!FSlots, Sm!A!PSlots

LEMMA RenSym == \A c : Ren([k |-> "sym", c |-> c]) = [k |-> "sym", c |-> vr[c]]
BY DEF Ren

LEMMA RenNull == Ren([k |-> "null", c |-> 0]) = [k |-> "null", c |-> 0]
BY DEF Ren

---- \* The joint commit of a kept key's wake

THEOREM JRetValue ==
  ASSUME KP, B!RvVI, Sm!RvVI, B!ClientStep, Sm!ClientStep,
         bdpc = "wake", sdpc = "wake", brpc = "done", srpc = "done",
         AL, VR, VA
  PROVE  /\ VA'
         /\ B!WakeRel(Root) /\ Sm!WakeRel(Root) =>
              /\ bcs'[Root] = "init" /\ scs'[Root] = "init"
              /\ bcval'[Root] = scval'[Root]
         /\ bcs'[bdrid] \in {"init", "resolved"} /\ scs'[sdrid] \in {"init", "resolved"}
         /\ (Sm!D!KeyOf(sdrid))' = vr[(B!D!KeyOf(bdrid))']
<1>1. /\ \A s \in B!A!Slots : bobj'[s] = IF B!RvListed(s) THEN B!D!SymV(B!RvC) ELSE bobj[s]
      /\ B!WakeRel(B!Root) => bcs'[B!Root] = "init" /\ bcval'[B!Root] = B!D!ObjV
      /\ bcs'[bdrid] \in {"init", "resolved"}
      /\ (B!D!KeyOf(bdrid))' = B!RvC
  BY Inst, B!RvRet
<1>2. /\ \A s \in Sm!A!Slots : sobj'[s] = IF Sm!RvListed(s) THEN Sm!D!SymV(Sm!RvC) ELSE sobj[s]
      /\ Sm!WakeRel(Sm!Root) => scs'[Sm!Root] = "init" /\ scval'[Sm!Root] = Sm!D!ObjV
      /\ scs'[sdrid] \in {"init", "resolved"}
      /\ (Sm!D!KeyOf(sdrid))' = Sm!RvC
  BY Inst, Sm!RvRet
<1>3. VA'
  <2>. SUFFICES ASSUME NEW k \in kept PROVE sobj'[F(pos[k])] = Ren(bobj'[F(k)])
    BY DEF VA
  <2>1. F(k) \in B!A!Slots /\ F(pos[k]) \in Sm!A!Slots BY Slots
  <2>2. B!RvListed(F(k)) <=> Sm!RvListed(F(pos[k])) BY DEF AL
  <2>3. CASE B!RvListed(F(k))
    <3>1. bobj'[F(k)] = [k |-> "sym", c |-> B!RvC] BY <1>1, <2>1, <2>3, Facts
    <3>2. sobj'[F(pos[k])] = [k |-> "sym", c |-> Sm!RvC] BY <1>2, <2>1, <2>2, <2>3, Facts
    <3>. QED BY <3>1, <3>2, RenSym DEF VR
  <2>4. CASE ~B!RvListed(F(k))
    <3>1. bobj'[F(k)] = bobj[F(k)] BY <1>1, <2>1, <2>4
    <3>2. sobj'[F(pos[k])] = sobj[F(pos[k])] BY <1>2, <2>1, <2>2, <2>4
    <3>. QED BY <3>1, <3>2 DEF VA
  <2>. QED BY <2>3, <2>4
<1>4. B!D!ObjV = Sm!D!ObjV BY DEF B!D!ObjV, Sm!D!ObjV
<1>. QED BY <1>1, <1>2, <1>3, <1>4, Facts DEF VR

\* A Bg wake of a key with no kept root reference (a removed key) leaves
\* the retained Bg field values.
THEOREM BRetRemoved ==
  ASSUME KP, B!RvVI, B!ClientStep, bdpc = "wake", brpc = "done", sobj' = sobj,
         NoKept, VA
  PROVE  VA'
<1>. SUFFICES ASSUME NEW k \in kept PROVE sobj'[F(pos[k])] = Ren(bobj'[F(k)])
  BY DEF VA
<1>1. \A s \in B!A!Slots : bobj'[s] = IF B!RvListed(s) THEN B!D!SymV(B!RvC) ELSE bobj[s]
  BY Inst, B!RvRet
<1>2. F(k) \in B!A!Slots BY Slots
<1>3. ~B!RvListed(F(k)) BY Facts DEF B!RvListed, NoKept, F
<1>. QED BY <1>1, <1>2, <1>3 DEF VA

---- \* The joint parse

THEOREM JEnterValue ==
  ASSUME KP, B!ClientStep, Sm!ClientStep, bdpc = "P1344", sdpc = "P1344"
  PROVE  PVA'
<1>1. bpi' = 1 BY Inst, B!RvP1344
<1>. QED BY <1>1 DEF PVA, KP

\* A kept reference field that waits: both runs store null.
THEOREM JNullValue ==
  ASSUME KP, B!RvVI, Sm!RvVI, B!ClientStep, Sm!ClientStep,
         bdpc = "P2357", sdpc = "P2357", bpi \in kept, spi = pos[bpi], PVA
  PROVE  PVA'
<1>1. bpv' = [bpv EXCEPT ![bpi] = B!D!NullV] /\ bpi' = bpi + 1 BY Inst, B!RvP2357
<1>2. spv' = [spv EXCEPT ![spi] = Sm!D!NullV] BY Inst, Sm!RvP2357
<1>3. DOMAIN bpv = 1 .. NFb /\ DOMAIN spv = 1 .. NFs BY DEF B!RvVI, B!RvDom, Sm!RvVI, Sm!RvDom
<1>4. \A k \in kept : k \in 1 .. NFb /\ pos[k] \in 1 .. NFs BY Slots
<1>. SUFFICES ASSUME NEW k \in kept, k < bpi' PROVE spv'[pos[k]] = Ren(bpv'[k])
  BY DEF PVA
<1>5. CASE k = bpi BY <1>1, <1>2, <1>3, <1>4, <1>5, Facts, RenNull
<1>6. CASE k # bpi
  <2>1. k < bpi BY <1>1, <1>4, <1>6
  <2>2. pos[k] # spi BY <1>6 DEF KP
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <2>1, <2>2 DEF PVA
<1>. QED BY <1>5, <1>6

\* A kept reference field of an initialized symbol: both runs store the
\* symbol, with renamed keys.
THEOREM JRefValue ==
  ASSUME KP, B!RvVI, Sm!RvVI, B!ClientStep, Sm!ClientStep,
         bdpc = "P2821", sdpc = "P2821", bpi \in kept, spi = pos[bpi], PVA,
         bcs[bprow[bpi][2][2]] = "init", scs[sprow[spi][2][2]] = "init",
         Sm!D!KeyOf(sprow[spi][2][2]) = vr[B!D!KeyOf(bprow[bpi][2][2])]
  PROVE  PVA'
<1>1. bpv' = [bpv EXCEPT ![bpi] = bcval[bprow[bpi][2][2]]] /\ bpi' = bpi + 1 BY Inst, B!RvP2821
<1>2. spv' = [spv EXCEPT ![spi] = scval[sprow[spi][2][2]]] BY Inst, Sm!RvP2821
<1>3. DOMAIN bpv = 1 .. NFb /\ DOMAIN spv = 1 .. NFs BY DEF B!RvVI, B!RvDom, Sm!RvVI, Sm!RvDom
<1>4. \A k \in kept : k \in 1 .. NFb /\ pos[k] \in 1 .. NFs BY Slots
<1>7. /\ bcval[bprow[bpi][2][2]] = [k |-> "sym", c |-> B!D!KeyOf(bprow[bpi][2][2])]
      /\ scval[sprow[spi][2][2]] = [k |-> "sym", c |-> Sm!D!KeyOf(sprow[spi][2][2])]
  <2>1. bprow[bpi][2][2] \in B!SymH /\ sprow[spi][2][2] \in Sm!SymH
    BY DEF B!RvVI, B!RvRow, B!RvField, Sm!RvVI, Sm!RvRow, Sm!RvField
  <2>. QED BY <2>1, Facts DEF B!RvVI, B!RvSym, Sm!RvVI, Sm!RvSym, B!D!KeyOf, Sm!D!KeyOf
<1>. SUFFICES ASSUME NEW k \in kept, k < bpi' PROVE spv'[pos[k]] = Ren(bpv'[k])
  BY DEF PVA
<1>5. CASE k = bpi BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>7, RenSym
<1>6. CASE k # bpi
  <2>1. k < bpi BY <1>1, <1>4, <1>6
  <2>2. pos[k] # spi BY <1>6 DEF KP
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <2>1, <2>2 DEF PVA
<1>. QED BY <1>5, <1>6

\* Bg alone at a removed field leaves the kept parsed values.
THEOREM BRemovedValue ==
  ASSUME KP, B!RvVI, B!ClientStep, bdpc \in {"P2357", "P2821"}, bpi \notin kept,
         spv' = spv, PVA
  PROVE  PVA'
<1>1. \E x : bpv' = [bpv EXCEPT ![bpi] = x] /\ bpi' = bpi + 1 BY Inst, B!RvP2357, B!RvP2821
<1>2. bpi \in Nat BY DEF B!RvVI, B!RvRow, B!RvPs
<1>3. \A k \in kept : k \in Nat BY Slots
<1>. SUFFICES ASSUME NEW k \in kept, k < bpi' PROVE spv'[pos[k]] = Ren(bpv'[k])
  BY DEF PVA
<1>4. k < bpi /\ k # bpi BY <1>1, <1>2, <1>3
<1>5. DOMAIN bpv = 1 .. NFb /\ k \in 1 .. NFb BY Slots DEF B!RvVI, B!RvDom
<1>. QED BY <1>1, <1>4, <1>5 DEF PVA

\* Parse statements that write no value, in Bg (alone or joint) and in Sm.
THEOREM BKeepValue ==
  ASSUME KP, B!RvVI, B!ClientStep, bdpc \in {"P6542", "P2672", "P2695", "P1237"}, spv' = spv, PVA
  PROVE  PVA'
<1>1. bpv' = bpv /\ bpi' = bpi BY Inst, B!RvParseKeep
<1>. QED BY <1>1 DEF PVA

THEOREM SKeepValue ==
  ASSUME KP, Sm!RvVI, Sm!ClientStep, sdpc \in {"P6542", "P2672", "P2695", "P1237"},
         bpv' = bpv, bpi' = bpi, PVA
  PROVE  PVA'
<1>1. spv' = spv BY Inst, Sm!RvParseKeep
<1>. QED BY <1>1 DEF PVA

\* The premises hold together: with every field kept, the identity
\* renaming, and Sm in the same state as Bg on the fields read.
THEOREM DiagPremises ==
  ASSUME NFb \in Nat \ {0}, NFs = NFb, Cardinality(Pool) <= 3,
         kept = 1 .. NFb, pos = [k \in kept |-> k],
         NEW X, vr = [x \in X |-> x], B!RvC \in X,
         \A k \in kept : bobj[F(k)].k = "sym" =>
                          bobj[F(k)] = [k |-> "sym", c |-> bobj[F(k)].c] /\ bobj[F(k)].c \in X,
         \A k \in kept : bpv[k].k = "sym" =>
                          bpv[k] = [k |-> "sym", c |-> bpv[k].c] /\ bpv[k].c \in X,
         sobj = bobj, spv = bpv, swl = bwl, sprow = bprow
  PROVE  KP /\ AL /\ VR /\ VA /\ PVA
<1>1. KP BY DEF KP
<1>2. \A x : x.k = "sym" /\ x = [k |-> "sym", c |-> x.c] /\ x.c \in X => Ren(x) = x BY DEF Ren
<1>3. \A x : x.k # "sym" => Ren(x) = x BY DEF Ren
<1>p. \A k \in kept : pos[k] = k OBVIOUS
<1>4. AL BY <1>p, Facts DEF AL, B!RvListed, Sm!RvListed
<1>5. VR BY DEF VR, B!RvC, Sm!RvC
<1>6. VA
  <2>. SUFFICES ASSUME NEW k \in kept PROVE sobj[F(pos[k])] = Ren(bobj[F(k)]) BY DEF VA
  <2>1. CASE bobj[F(k)].k = "sym" BY <2>1, <1>2, <1>p
  <2>2. CASE bobj[F(k)].k # "sym" BY <2>2, <1>3, <1>p
  <2>. QED BY <2>1, <2>2
<1>7. PVA
  <2>. SUFFICES ASSUME NEW k \in kept PROVE spv[pos[k]] = Ren(bpv[k]) BY DEF PVA
  <2>1. CASE bpv[k].k = "sym" BY <2>1, <1>2, <1>p
  <2>2. CASE bpv[k].k # "sym" BY <2>2, <1>3, <1>p
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>4, <1>5, <1>6, <1>7

\* The joint parse end: each root object takes its parsed values.
THEOREM JEndValue ==
  ASSUME KP, B!ClientStep, Sm!ClientStep, bdpc = "P1237", sdpc = "P1237", PVA,
         \A k \in kept : k < bpi
  PROVE  VA'
<1>1. \A k \in 1 .. NFb : bobj'[F(k)] = bpv[k] BY Inst, B!RvP1237, Facts
<1>2. \A k \in 1 .. NFs : sobj'[F(k)] = spv[k] BY Inst, Sm!RvP1237, Facts
<1>. QED BY <1>1, <1>2, Slots DEF VA, PVA

\* Between asynchronous parse ends, one side has committed its object,
\* while the other still holds parsed values. These are step lemmas;
\* preservation across any intervening step is a separate obligation.
BgEnded == \A k \in kept : spv[pos[k]] = Ren(bobj[F(k)])
SmEnded == \A k \in kept : sobj[F(pos[k])] = Ren(bpv[k])

THEOREM BEndFirst ==
  ASSUME KP, B!ClientStep, bdpc = "P1237", PVA, \A k \in kept : k < bpi,
         UNCHANGED spv
  PROVE  BgEnded'
<1>1. \A k \in 1 .. NFb : bobj'[F(k)] = bpv[k] BY Inst, B!RvP1237, Facts
<1>. QED BY <1>1, Slots DEF BgEnded, PVA

THEOREM SEndSecond ==
  ASSUME KP, Sm!ClientStep, sdpc = "P1237", BgEnded, UNCHANGED bobj
  PROVE  VA'
<1>1. \A k \in 1 .. NFs : sobj'[F(k)] = spv[k] BY Inst, Sm!RvP1237, Facts
<1>. QED BY <1>1, Slots DEF VA, BgEnded

THEOREM SEndFirst ==
  ASSUME KP, Sm!ClientStep, sdpc = "P1237", PVA, \A k \in kept : k < bpi,
         UNCHANGED bpv
  PROVE  SmEnded'
<1>1. \A k \in 1 .. NFs : sobj'[F(k)] = spv[k] BY Inst, Sm!RvP1237, Facts
<1>. QED BY <1>1, Slots DEF SmEnded, PVA

THEOREM BEndSecond ==
  ASSUME KP, B!ClientStep, bdpc = "P1237", SmEnded, UNCHANGED sobj
  PROVE  VA'
<1>1. \A k \in 1 .. NFb : bobj'[F(k)] = bpv[k] BY Inst, B!RvP1237, Facts
<1>. QED BY <1>1, Slots DEF VA, SmEnded
====
