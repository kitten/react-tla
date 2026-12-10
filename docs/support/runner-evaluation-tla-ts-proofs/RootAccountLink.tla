---- MODULE RootAccountLink ----
EXTENDS Integers, FiniteSetTheorems, TLAPS

\* Two live H runs of one key wake: Bg with every root field and Sm with
\* the kept fields, each through RootAccount. The loads need the top-level
\* WakeRel of FlightScalarRunWake and node --stack-size=30000.
CONSTANTS Pool, NFb, NFs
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

B == INSTANCE RootAccount WITH Pool <- Pool, NF <- NFb,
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
Sm == INSTANCE RootAccount WITH Pool <- Pool, NF <- NFs,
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
\* The root references on the lists of the chunks other than d.
OthersB(d) == B!ListedOf(brefs) - B!RootCount(brefs[d])
OthersS(d) == Sm!ListedOf(srefs) - Sm!RootCount(srefs[d])
\* Kept projection, per list: Sm lists no more root references than Bg.
Proj == \A i \in Ids : Sm!RootCount(srefs[i]) <= B!RootCount(brefs[i])
Out == boext[Root] - soext[Root]

\* The assumption of each instance, which its theorems take.
LEMMA Inst ==
  /\ NFb \in Nat \ {0} /\ B!Cardinality(Pool) <= 3
  /\ NFs \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3
BY LinkConst DEF B!Cardinality, Sm!Cardinality, Cardinality

LEMMA Facts ==
  /\ B!D!Ids = Ids /\ Sm!D!Ids = Ids /\ B!Root = Root /\ Sm!Root = Root
  BY DEF Ids, Root, B!D!Ids, Sm!D!Ids, B!Root, Sm!Root, B!D!Root, Sm!D!Root

\* Out at a common key wake is the removed root references on the lists
\* not being woken. It follows from the two run invariants and Proj.
THEOREM LinkOut ==
  ASSUME B!RA, Sm!RA, bdpc = "wake", sdpc = "wake", bdrid = sdrid, Proj
  PROVE  /\ Out = OthersB(bdrid) - OthersS(sdrid)
         /\ Out \in Nat
<1>1. /\ boext[Root] = OthersB(bdrid) /\ boext[Root] \in Nat
  BY Inst, B!WakeOut, Facts DEF OthersB
<1>2. /\ soext[Root] = OthersS(sdrid) /\ soext[Root] \in Nat
  BY Inst, Sm!WakeOut, Facts DEF OthersS
<1>3. /\ \A i \in Ids : B!RootCount(brefs[i]) \in Nat /\ \A i \in Ids : Sm!RootCount(srefs[i]) \in Nat
      /\ bdrid \in Ids
  BY Inst, B!CRefs, Sm!CRefs, Facts DEF B!RA, B!WakeInv
<1>4. OthersB(bdrid) - OthersS(sdrid) \in Nat
  BY <1>3 DEF OthersB, OthersS, Proj, B!ListedOf, Sm!ListedOf, Ids
<1>. QED BY <1>1, <1>2, <1>4 DEF Out

\* Zero direction. While Bg still owes a removed root reference on a list
\* not being woken, Bg's root count stays positive in this wake and Bg does
\* not release the root at its return. So a release of Sm at that return
\* has a different status in Bg: committing it is not matched.
THEOREM LinkZero ==
  ASSUME B!RA, Sm!RA, bdpc = "wake", sdpc = "wake", bdrid = sdrid, Proj,
         OthersB(bdrid) - OthersS(sdrid) > 0
  PROVE  /\ bhdeps[Root] > 0
         /\ ~B!WakeRel(Root)
         /\ Sm!WakeRel(Root) => ~B!WakeRel(Root)
<1>1. Out = OthersB(bdrid) - OthersS(sdrid) /\ Out \in Nat BY LinkOut
<1>2. /\ boext[Root] = OthersB(bdrid) /\ boext[Root] \in Nat
      /\ soext[Root] = OthersS(sdrid) /\ soext[Root] \in Nat
      /\ bhdeps[Root] >= boext[Root]
  BY Inst, B!WakeOut, Sm!WakeOut, Facts DEF OthersB, OthersS
<1>3. boext[Root] > 0 BY <1>1, <1>2 DEF Out
<1>4. bhdeps[Root] \in Int BY Facts DEF B!RA
<1>5. bhdeps[Root] > 0 BY <1>2, <1>3, <1>4
<1>6. ~B!WakeRel(Root)
  <2>1. bwost[Root] = "init" => boext[Root] = 0 BY Facts DEF B!RA, B!WakeInv
  <2>. QED BY <2>1, <1>3 DEF B!WakeRel
<1>. QED BY <1>5, <1>6
====
