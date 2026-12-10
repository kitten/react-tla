---- MODULE WireMatch ----
EXTENDS Integers, Sequences, FiniteSets, TLAPS, WakeKeys

\* Wire correspondence of the LLP 0173 B11 deletion for two live H runs:
\* Bg with every field and Sm with the kept fields. KK is the set of kept
\* keys, KI the kept chunk IDs and sg the ID renaming. The relation WRel
\* states that each FIFO of Sm is the kept projection of the same FIFO of
\* Bg under WireProj: the wire (tags, and import texts), the import rows
\* and the regular rows (with the row taken by BeginRow set aside until
\* E3745), and the producer import and regular queues. An import is kept
\* when its key is kept; IK ties the kept keys to KI along the transport.
\*
\* Proved operator lemmas, each over the live actions of both runs:
\* - a kept FlushImp of both runs, and a kept FlushReg of both runs,
\*   preserve the relation; at a shared backpressure result the skipped
\*   imports of Sm are the renamed kept skipped imports of Bg (K4 latch);
\* - a removed FlushImp of Bg alone preserves it; if no kept import
\*   follows a removed backpressure import, Sm has no import left (K4);
\* - at a Bg BeginRow with a kept head and Sm idle, the Sm BeginRow guard
\*   holds with the same tag; the joint BeginRow preserves the relation and
\*   gives the joint row-entry guard of RootListProj (bdrid in KI and
\*   sdrid = sg[bdrid]) from the wire, not as an assumption;
\* - a Bg BeginRow with a removed head, alone, preserves it and enters a
\*   removed import (bdrid not in KI);
\* - every other step of either run keeps the transport relation, given
\*   the P2695 clause of IDP (WireAlign!CaseP) for each run.
\* Premises, not derived here: IKp for the producer imports, which a
\* caller append must establish; CallerStep is excluded from the
\* producer-queue frame, so matching caller appends are open. The follower
\* guard is shown for BeginRow only: that the producer phases, the latch
\* and the capacity let Sm flush when Bg does is open, and so is the
\* reachability of these states in a deletion run. ENABLED is not used;
\* BeginRowFollow states the guard conjuncts. The kept import snapshot
\* frame relates the selected key texts, not the root's field values.
\* No completion, Q60 cutoff or Q62 result is claimed.
CONSTANTS Pool, NFb, NFs, KK, KI, sg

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

B == INSTANCE WireAlign WITH Pool <- Pool, NF <- NFb,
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
Sm == INSTANCE WireAlign WITH Pool <- Pool, NF <- NFs,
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


\* Producer imports, import rows, the wire, and regular rows.
WP == INSTANCE WireProj WITH Kp <- LAMBDA r : r.ref[2] \in KK,
                             Mt <- LAMBDA r, s : s.ref = r.ref /\ s.id = sg[r.id]
WQ == INSTANCE WireProj WITH Kp <- LAMBDA r : r.key \in KK,
                             Mt <- LAMBDA r, s : s.key = r.key /\ s.id = sg[r.id]
WW == INSTANCE WireProj WITH Kp <- LAMBDA e : e.tag = "reg" \/ e.json[1][2][2] \in KK,
                             Mt <- LAMBDA e, d : d.tag = e.tag /\ (e.tag = "imp" => d.json = e.json)
WG == INSTANCE WireProj WITH Kp <- LAMBDA r : TRUE,
                             Mt <- LAMBDA r, s : s.id = sg[r.id]

KeptW(e) == e.tag = "reg" \/ e.json[1][2][2] \in KK
Sq(q) == q \in Seq({q[j] : j \in DOMAIN q})

\* The transport relation.
WRel ==
  /\ WW!WR(bwire, swire)
  /\ WQ!WR(B!SelI, Sm!SelI)
  /\ WG!WR(B!SelR, Sm!SelR)
\* The producer queues.
WRelP == WP!WR(bimp, simp) /\ WG!WR(breg, sreg)
\* Kept keys and kept IDs agree on the queued imports of Bg.
IKe(r) == r.id \in KI <=> r.key \in KK
IKr(r) == r.id \in KI <=> r.ref[2] \in KK
IKq == \A j \in DOMAIN B!SelI : IKe(B!SelI[j])
IKp == \A j \in DOMAIN bimp : IKr(bimp[j])
\* Both runs aligned, and the producer queues are sequences.
Ty == B!Al /\ Sm!Al /\ Sq(bimp) /\ Sq(simp) /\ Sq(breg) /\ Sq(sreg)

---- \* Facts

\* The assumption of FlightScalarRunWake for each instance.
LEMMA Inst ==
  /\ NFb \in Nat \ {0} /\ B!Cardinality(Pool) <= 3
  /\ NFs \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3
BY LinkConst DEF B!Cardinality, Sm!Cardinality, Cardinality
USE Inst

LEMMA SqIs ==
  ASSUME NEW q
  PROVE  /\ (Sq(q) <=> WP!IsSeq(q)) /\ (Sq(q) <=> WQ!IsSeq(q))
         /\ (Sq(q) <=> WW!IsSeq(q)) /\ (Sq(q) <=> WG!IsSeq(q))
         /\ (Sq(q) <=> B!Sq(q)) /\ (Sq(q) <=> Sm!Sq(q))
         /\ (Sq(q) <=> B!WI!IsSeq(q)) /\ (Sq(q) <=> B!WG!IsSeq(q))
         /\ (Sq(q) <=> Sm!WI!IsSeq(q)) /\ (Sq(q) <=> Sm!WG!IsSeq(q))
BY DEF Sq, WP!IsSeq, WQ!IsSeq, WW!IsSeq, WG!IsSeq, B!Sq, Sm!Sq, B!WI!IsSeq, B!WG!IsSeq,
       Sm!WI!IsSeq, Sm!WG!IsSeq

LEMMA TySel ==
  ASSUME Ty
  PROVE  /\ Sq(bwire) /\ Sq(swire) /\ Sq(biq) /\ Sq(siq) /\ Sq(brq) /\ Sq(srq)
         /\ Sq(B!SelI) /\ Sq(Sm!SelI) /\ Sq(B!SelR) /\ Sq(Sm!SelR)
<1>1. /\ B!Sq(bwire) /\ B!Sq(biq) /\ B!Sq(brq) /\ Sm!Sq(swire) /\ Sm!Sq(siq) /\ Sm!Sq(srq)
  BY DEF Ty, B!Al, Sm!Al
<1>2. B!Sq(B!SelI) /\ B!Sq(B!SelR) BY B!SelSq DEF Ty
<1>3. Sm!Sq(Sm!SelI) /\ Sm!Sq(Sm!SelR) BY Sm!SelSq DEF Ty
<1>. QED BY <1>1, <1>2, <1>3 DEF Sq, B!Sq, Sm!Sq

LEMMA ImpJKey == ASSUME NEW r PROVE B!ImpJ(r)[1][2][2] = r.ref[2]
BY DEF B!ImpJ

LEMMA ImpJSame == ASSUME NEW r, NEW s, s.ref = r.ref PROVE Sm!ImpJ(s) = B!ImpJ(r)
BY DEF B!ImpJ, Sm!ImpJ

LEMMA ImpRowF ==
  ASSUME NEW r
  PROVE  /\ B!ImpRow(r).key = r.ref[2] /\ B!ImpRow(r).id = r.id
         /\ Sm!ImpRow(r).key = r.ref[2] /\ Sm!ImpRow(r).id = r.id
BY DEF B!ImpRow, Sm!ImpRow, B!A!Row, Sm!A!Row

\* The domain of a queue grown or shrunk at the ends.
LEMMA QEnds ==
  ASSUME NEW q, Sq(q)
  PROVE  /\ DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat
         /\ \A x : /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
                   /\ Append(q, x)[Len(q) + 1] = x
                   /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
         /\ q # <<>> => /\ Len(q) >= 1 /\ Head(q) = q[1] /\ 1 \in DOMAIN q
                        /\ DOMAIN Tail(q) = 1 .. Len(q) - 1
                        /\ \A j \in 1 .. Len(q) - 1 : Tail(q)[j] = q[j + 1]
<1>1. DOMAIN q = 1 .. Len(q) /\ Len(q) \in Nat BY WP!SeqFacts, SqIs DEF WP!Idx
<1>2. ASSUME NEW x
      PROVE  /\ DOMAIN Append(q, x) = 1 .. Len(q) + 1
             /\ Append(q, x)[Len(q) + 1] = x
             /\ \A j \in 1 .. Len(q) : Append(q, x)[j] = q[j]
  <2>1. WP!IsSeq(Append(q, x)) /\ Len(Append(q, x)) = Len(q) + 1
        /\ Append(q, x)[Len(q) + 1] = x /\ \A j \in WP!Idx(q) : Append(q, x)[j] = q[j]
    BY WP!AppSeq, SqIs
  <2>2. DOMAIN Append(q, x) = 1 .. Len(Append(q, x)) BY <2>1, WP!SeqFacts DEF WP!Idx
  <2>. QED BY <2>1, <2>2 DEF WP!Idx
<1>3. ASSUME q # <<>>
      PROVE  /\ Len(q) >= 1 /\ Head(q) = q[1] /\ 1 \in DOMAIN q
             /\ DOMAIN Tail(q) = 1 .. Len(q) - 1
             /\ \A j \in 1 .. Len(q) - 1 : Tail(q)[j] = q[j + 1]
  <2>1. /\ Len(q) >= 1 /\ Head(q) = q[1] /\ WP!IsSeq(Tail(q)) /\ Len(Tail(q)) = Len(q) - 1
        /\ \A j \in WP!Idx(Tail(q)) : Tail(q)[j] = q[j + 1]
    BY <1>3, WP!SeqFacts, SqIs
  <2>2. DOMAIN Tail(q) = 1 .. Len(Tail(q)) BY <2>1, WP!SeqFacts DEF WP!Idx
  <2>. QED BY <1>1, <2>1, <2>2 DEF WP!Idx
<1>. QED BY <1>1, <1>2, <1>3

LEMMA IKeApp ==
  ASSUME NEW q, Sq(q), \A j \in DOMAIN q : IKe(q[j]), NEW x, IKe(x)
  PROVE  \A j \in DOMAIN Append(q, x) : IKe(Append(q, x)[j])
BY QEnds

LEMMA IKeTail ==
  ASSUME NEW q, Sq(q), q # <<>>, \A j \in DOMAIN q : IKe(q[j])
  PROVE  (\A j \in DOMAIN Tail(q) : IKe(Tail(q)[j])) /\ IKe(Head(q))
BY QEnds

LEMMA IKrTail ==
  ASSUME NEW q, Sq(q), q # <<>>, \A j \in DOMAIN q : IKr(q[j])
  PROVE  (\A j \in DOMAIN Tail(q) : IKr(Tail(q)[j])) /\ IKr(Head(q))
BY QEnds

\* WireProj!WRImage for the IDs of the producer imports.
LEMMA IdImage ==
  ASSUME NEW bq, NEW sq, WP!WR(bq, sq)
  PROVE  {sq[j].id : j \in WP!Idx(sq)} = {sg[bq[i].id] : i \in WP!KIdx(bq)}
<1>1. PICK f \in [WP!Idx(sq) -> WP!Idx(bq)] : WP!PW(bq, sq, f) BY DEF WP!WR
<1>2. \A j \in WP!Idx(sq) : sq[j].id = sg[bq[f[j]].id] BY <1>1 DEF WP!PW
<1>3. ASSUME NEW i \in WP!KIdx(bq) PROVE \E j \in WP!Idx(sq) : f[j] = i BY <1>1 DEF WP!PW
<1>4. \A j \in WP!Idx(sq) : f[j] \in WP!KIdx(bq) BY <1>1 DEF WP!PW
<1>. QED BY <1>2, <1>3, <1>4

---- \* Flush writes

\* Both runs write the same kept import.
THEOREM FlushImpKept ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushImp, Sm!FlushImp, Head(bimp).ref[2] \in KK
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ bncap' = FALSE /\ sncap' = FALSE =>
              sskip' = {sg[x] : x \in bskip' \cap KI}
<1>. DEFINE hb == Head(bimp)  hs == Head(simp)
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(B!SelI) /\ Sq(Sm!SelI) /\ Sq(B!SelR) /\ Sq(Sm!SelR)
      /\ Sq(bimp) /\ Sq(simp) /\ Sq(breg) /\ Sq(sreg)
  BY TySel DEF Ty
<1>1. /\ B!SelI' = Append(B!SelI, B!ImpRow(hb)) /\ B!SelR' = B!SelR
      /\ bwire' = Append(bwire, [tag |-> "imp", json |-> B!ImpJ(hb)])
      /\ Sm!SelI' = Append(Sm!SelI, Sm!ImpRow(hs)) /\ Sm!SelR' = Sm!SelR
      /\ swire' = Append(swire, [tag |-> "imp", json |-> Sm!ImpJ(hs)])
  BY B!SelFlushImp, Sm!SelFlushImp DEF Ty
<1>2. /\ bimp' = Tail(bimp) /\ breg' = breg /\ bimp # <<>>
      /\ simp' = Tail(simp) /\ sreg' = sreg /\ simp # <<>>
      /\ bncap' = FALSE => bskip' = {Tail(bimp)[k].id : k \in DOMAIN Tail(bimp)}
      /\ sncap' = FALSE => sskip' = {Tail(simp)[k].id : k \in DOMAIN Tail(simp)}
  BY B!FlushImpQ, Sm!FlushImpQ
<1>3. /\ hs.ref = hb.ref /\ hs.id = sg[hb.id]
      /\ WP!WR(Tail(bimp), Tail(simp))
  BY <1>0, <1>2, SqIs, WP!WRHeadK DEF WRelP
<1>4. WW!WR(bwire', swire')
  <2>1. KeptW([tag |-> "imp", json |-> B!ImpJ(hb)]) BY ImpJKey DEF KeptW
  <2>2. Sm!ImpJ(hs) = B!ImpJ(hb) BY <1>3, ImpJSame
  <2>. QED BY <2>1, <2>2, <1>0, <1>1, SqIs, WW!WRAppK DEF WRel, KeptW
<1>5. WQ!WR(B!SelI', Sm!SelI')
  <2>1. B!ImpRow(hb).key \in KK /\ Sm!ImpRow(hs).key = B!ImpRow(hb).key
        /\ Sm!ImpRow(hs).id = sg[B!ImpRow(hb).id]
    BY <1>3, ImpRowF
  <2>. QED BY <2>1, <1>0, <1>1, SqIs, WQ!WRAppK DEF WRel
<1>6. WRel' BY <1>1, <1>4, <1>5 DEF WRel
<1>7. WRelP' BY <1>2, <1>3 DEF WRelP
<1>8. IKq'
  <2>1. B!ImpRow(hb).id \in KI <=> B!ImpRow(hb).key \in KK
    BY <1>0, <1>2, IKrTail, ImpRowF DEF IKp, IKr, IKe
  <2>. QED BY <2>1, <1>0, <1>1, IKeApp DEF IKq, IKe
<1>9. IKp' BY <1>0, <1>2, IKrTail DEF IKp
<1>10. ASSUME bncap' = FALSE, sncap' = FALSE PROVE sskip' = {sg[x] : x \in bskip' \cap KI}
  <2>. DEFINE tb == Tail(bimp)  ts == Tail(simp)
  <2>1. Sq(tb) /\ Sq(ts) BY <1>0, <1>2, WP!SeqFacts, SqIs
  <2>2. {ts[j].id : j \in WP!Idx(ts)} = {sg[tb[i].id] : i \in WP!KIdx(tb)}
    BY <1>3, IdImage
  <2>3. \A i \in DOMAIN tb : tb[i].id \in KI <=> tb[i].ref[2] \in KK
    BY <1>0, <1>2, IKrTail DEF IKp, IKr
  <2>4. DOMAIN tb = WP!Idx(tb) /\ DOMAIN ts = WP!Idx(ts) BY <2>1, WP!SeqFacts, SqIs
  <2>5. {sg[x] : x \in {tb[k].id : k \in DOMAIN tb} \cap KI} = {sg[tb[i].id] : i \in WP!KIdx(tb)}
    BY <2>3, <2>4 DEF WP!KIdx
  <2>. QED BY <2>2, <2>4, <2>5, <1>2, <1>10
<1>. QED BY <1>6, <1>7, <1>8, <1>9, <1>10

\* Bg writes a removed import; Sm does not move.
THEOREM FlushImpRemoved ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushImp, UNCHANGED Sm!vars,
         Head(bimp).ref[2] \notin KK
  PROVE  WRel' /\ WRelP' /\ IKq' /\ IKp'
<1>. DEFINE hb == Head(bimp)
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(B!SelI) /\ Sq(Sm!SelI) /\ Sq(B!SelR) /\ Sq(Sm!SelR)
      /\ Sq(bimp) /\ Sq(simp) /\ Sq(breg) /\ Sq(sreg)
  BY TySel DEF Ty
<1>1. /\ B!SelI' = Append(B!SelI, B!ImpRow(hb)) /\ B!SelR' = B!SelR
      /\ bwire' = Append(bwire, [tag |-> "imp", json |-> B!ImpJ(hb)])
  BY B!SelFlushImp DEF Ty
<1>2. /\ bimp' = Tail(bimp) /\ breg' = breg /\ bimp # <<>> BY B!FlushImpQ
<1>3. UNCHANGED <<swire, siq, srq, sdpc, sdlab, simp, sreg>>
  BY DEF Sm!vars, Sm!callerV, Sm!clientV, Sm!joinV
<1>4. Sm!SelI' = Sm!SelI /\ Sm!SelR' = Sm!SelR BY <1>3 DEF Sm!SelI, Sm!SelR
<1>5. WP!WR(Tail(bimp), simp) BY <1>0, <1>2, SqIs, WP!WRHeadD DEF WRelP
<1>6. WW!WR(bwire', swire')
  BY <1>0, <1>1, <1>3, ImpJKey, SqIs, WW!WRAppD DEF WRel
<1>7. WQ!WR(B!SelI', Sm!SelI')
  <2>1. ~(B!ImpRow(hb).key \in KK) BY ImpRowF
  <2>. QED BY <2>1, <1>0, <1>1, <1>4, SqIs, WQ!WRAppD DEF WRel
<1>8. IKq'
  <2>1. B!ImpRow(hb).id \in KI <=> B!ImpRow(hb).key \in KK
    BY <1>0, <1>2, IKrTail, ImpRowF DEF IKp, IKr, IKe
  <2>. QED BY <2>1, <1>0, <1>1, IKeApp DEF IKq, IKe
<1>9. IKp' BY <1>0, <1>2, IKrTail DEF IKp
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9 DEF WRel, WRelP

\* K4: a removed import that reports backpressure, with no kept import
\* after it, leaves Sm with no import to write.
THEOREM K4Removed ==
  ASSUME Ty, WRelP, bimp # <<>>, Head(bimp).ref[2] \notin KK,
         \A k \in DOMAIN Tail(bimp) : Tail(bimp)[k].ref[2] \notin KK
  PROVE  simp = <<>>
<1>0. Sq(bimp) /\ Sq(simp) BY DEF Ty
<1>1. WP!WR(Tail(bimp), simp) BY <1>0, SqIs, WP!WRHeadD DEF WRelP
<1>2. Sq(Tail(bimp)) /\ DOMAIN Tail(bimp) = WP!Idx(Tail(bimp))
  BY <1>0, WP!SeqFacts, SqIs
<1>. QED BY <1>0, <1>1, <1>2, SqIs, WP!WRNone

\* Both runs write their regular row.
THEOREM FlushRegKept ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!FlushReg, Sm!FlushReg
  PROVE  WRel' /\ WRelP' /\ IKq' /\ IKp'
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(B!SelI) /\ Sq(Sm!SelI) /\ Sq(B!SelR) /\ Sq(Sm!SelR)
      /\ Sq(bimp) /\ Sq(simp) /\ Sq(breg) /\ Sq(sreg)
  BY TySel DEF Ty
<1>1. /\ B!SelR' = Append(B!SelR, B!RegRow) /\ B!SelI' = B!SelI /\ B!RegRow.id = Head(breg).id
      /\ bwire' = Append(bwire, [tag |-> "reg", json |-> B!RegJ(Head(breg))])
      /\ Sm!SelR' = Append(Sm!SelR, Sm!RegRow) /\ Sm!SelI' = Sm!SelI
      /\ Sm!RegRow.id = Head(sreg).id
      /\ swire' = Append(swire, [tag |-> "reg", json |-> Sm!RegJ(Head(sreg))])
  BY B!SelFlushReg, Sm!SelFlushReg DEF Ty
<1>2. /\ breg' = Tail(breg) /\ bimp' = bimp /\ breg # <<>>
      /\ sreg' = Tail(sreg) /\ simp' = simp /\ sreg # <<>>
  BY B!FlushRegQ, Sm!FlushRegQ
<1>3. Head(sreg).id = sg[Head(breg).id] /\ WG!WR(Tail(breg), Tail(sreg))
  BY <1>0, <1>2, SqIs, WG!WRHeadK DEF WRelP
<1>4. WW!WR(bwire', swire') BY <1>0, <1>1, SqIs, WW!WRAppK DEF WRel
<1>5. WG!WR(B!SelR', Sm!SelR') BY <1>0, <1>1, <1>3, SqIs, WG!WRAppK DEF WRel
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF WRel, WRelP, IKq, IKp

---- \* Row heads

\* The guard of the follower's BeginRow at a kept driver head.
THEOREM BeginRowFollow ==
  ASSUME Ty, WRel, B!BeginRow, KeptW(Head(bwire)), sdpc = "idle"
  PROVE  /\ swire # <<>> /\ Head(swire).tag = Head(bwire).tag
         /\ Head(swire).tag = "imp" => siq # <<>>
         /\ Head(swire).tag = "reg" => srq # <<>>
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(siq) /\ Sq(srq) BY TySel
<1>1. bdpc = "idle" /\ bwire # <<>> BY B!BeginRowQ
<1>2. swire # <<>> /\ Head(swire).tag = Head(bwire).tag
  BY <1>0, <1>1, SqIs, WW!WRHeadK DEF WRel, KeptW
<1>3. Sm!SelI = siq /\ Sm!SelR = srq /\ Sm!WI!WR(swire, siq) /\ Sm!WG!WR(swire, srq)
  BY DEF Ty, Sm!Al, Sm!SelI, Sm!SelR
<1>4. Head(swire).tag = "imp" => siq # <<>> BY <1>0, <1>2, <1>3, SqIs, Sm!WI!WRHeadK
<1>5. Head(swire).tag = "reg" => srq # <<>> BY <1>0, <1>2, <1>3, SqIs, Sm!WG!WRHeadK
<1>. QED BY <1>2, <1>4, <1>5

PairedSnapshot ==
  /\ B!ImportActive /\ Sm!ImportActive
  /\ B!ImportSnapshot /\ Sm!ImportSnapshot
  /\ bchead.key \in KK /\ schead.key = bchead.key

\* Both runs take a kept head: the same tag, and the import entry has a
\* kept Bg ID and its renamed Sm ID.
THEOREM BeginRowKept ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!BeginRow, Sm!BeginRow, KeptW(Head(bwire))
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ sdlab' = bdlab' /\ bdpc' = "start" /\ sdpc' = "start"
         /\ bdlab' = "imp" => bdrid' \in KI /\ sdrid' = sg[bdrid']
         /\ bdlab' = "reg" => sdrid' = sg[bdrid']
         /\ bdlab' = "imp" => PairedSnapshot'
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(biq) /\ Sq(siq) /\ Sq(brq) /\ Sq(srq)
  BY TySel
<1>1. /\ bdpc = "idle" /\ bwire # <<>> /\ bwire' = Tail(bwire)
      /\ bdpc' = "start" /\ bdlab' = Head(bwire).tag
      /\ bdrid' = (IF Head(bwire).tag = "imp" THEN Head(biq) ELSE Head(brq)).id
      /\ UNCHANGED <<biq, brq, bimp, breg>>
  BY B!BeginRowQ
<1>2. /\ sdpc = "idle" /\ swire # <<>> /\ swire' = Tail(swire)
      /\ sdpc' = "start" /\ sdlab' = Head(swire).tag
      /\ sdrid' = (IF Head(swire).tag = "imp" THEN Head(siq) ELSE Head(srq)).id
      /\ UNCHANGED <<siq, srq, simp, sreg>>
  BY Sm!BeginRowQ
<1>3. /\ Head(swire).tag = Head(bwire).tag
      /\ (Head(bwire).tag = "imp" => Head(swire).json = Head(bwire).json)
      /\ WW!WR(Tail(bwire), Tail(swire))
  BY <1>0, <1>1, SqIs, WW!WRHeadK DEF WRel, KeptW
<1>4. /\ B!SelI = biq /\ B!SelR = brq /\ Sm!SelI = siq /\ Sm!SelR = srq
      /\ WQ!WR(biq, siq) /\ WG!WR(brq, srq)
      /\ B!WI!WR(bwire, biq) /\ B!WG!WR(bwire, brq)
  BY <1>1, <1>2 DEF WRel, Ty, B!Al, B!SelI, B!SelR, Sm!SelI, Sm!SelR
<1>5. CASE Head(bwire).tag = "imp"
  <2>1. biq # <<>> /\ Head(bwire).json[1][2][2] = Head(biq).key
    BY <1>0, <1>1, <1>4, <1>5, SqIs, B!WI!WRHeadK
  <2>2. Head(biq).key \in KK BY <2>1, <1>5 DEF KeptW
  <2>3. /\ siq # <<>> /\ Head(siq).key = Head(biq).key /\ Head(siq).id = sg[Head(biq).id]
        /\ WQ!WR(Tail(biq), Tail(siq))
    BY <2>1, <2>2, <1>0, <1>4, SqIs, WQ!WRHeadK
  <2>4. Head(biq).id \in KI BY <2>1, <2>2, <1>0, <1>4, IKeTail DEF IKq, IKe
  <2>5. /\ B!SelI' = Tail(biq) /\ Sm!SelI' = Tail(siq)
        /\ B!SelR' = brq /\ Sm!SelR' = srq
    BY <1>1, <1>2, <1>3, <1>5 DEF B!SelI, B!SelR, Sm!SelI, Sm!SelR
  <2>6. IKq' BY <2>1, <2>5, <1>0, <1>4, IKeTail DEF IKq
  <2>7. B!ImportActive' /\ B!ImportSnapshot' /\ bchead' = Head(biq)
    BY <1>0, <1>5, <2>1, B!BeginImportSnapshot DEF Sq, B!Sq
  <2>8. Sm!ImportActive' /\ Sm!ImportSnapshot' /\ schead' = Head(siq)
    BY <1>0, <1>3, <1>5, <2>3, Sm!BeginImportSnapshot DEF Sq, Sm!Sq
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <2>2, <2>3, <2>4, <2>5, <2>6, <2>7, <2>8
              DEF WRel, WRelP, IKp, PairedSnapshot
<1>6. CASE Head(bwire).tag = "reg"
  <2>1. brq # <<>> BY <1>0, <1>1, <1>4, <1>6, SqIs, B!WG!WRHeadK
  <2>2. /\ srq # <<>> /\ Head(srq).id = sg[Head(brq).id] /\ WG!WR(Tail(brq), Tail(srq))
    BY <2>1, <1>0, <1>4, SqIs, WG!WRHeadK
  <2>3. /\ B!SelI' = biq /\ Sm!SelI' = siq
        /\ B!SelR' = Tail(brq) /\ Sm!SelR' = Tail(srq)
    BY <1>1, <1>2, <1>3, <1>6 DEF B!SelI, B!SelR, Sm!SelI, Sm!SelR
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <1>6, <2>2, <2>3 DEF WRel, WRelP, IKq, IKp
<1>7. CASE Head(bwire).tag \notin {"imp", "reg"}
  <2>1. /\ B!SelI' = biq /\ Sm!SelI' = siq /\ B!SelR' = brq /\ Sm!SelR' = srq
    BY <1>1, <1>2, <1>3, <1>7 DEF B!SelI, B!SelR, Sm!SelI, Sm!SelR
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <1>7, <2>1 DEF WRel, WRelP, IKq, IKp
<1>. QED BY <1>5, <1>6, <1>7

\* Both snapshots belong to the same BeginRow pair while both imports
\* remain active. Each side can take E3745 or advance its wake separately.
THEOREM PairedSnapshotKeep ==
  ASSUME PairedSnapshot, B!ImportActive', Sm!ImportActive',
         [B!Next]_B!vars, [Sm!Next]_Sm!vars
  PROVE PairedSnapshot'
<1>1. B!ImportSnapshot' /\ bchead' = bchead
  BY Inst, B!ImportSnapshotKeep DEF PairedSnapshot
<1>2. Sm!ImportSnapshot' /\ schead' = schead
  BY Inst, Sm!ImportSnapshotKeep DEF PairedSnapshot
<1>. QED BY <1>1, <1>2 DEF PairedSnapshot

THEOREM PairedWakeKeys ==
  ASSUME PairedSnapshot, bdpc = "wake", sdpc = "wake"
  PROVE MatchedWakeKeys(KK, bprow, sprow, bchead, schead)
BY DEF PairedSnapshot, B!ImportSnapshot, Sm!ImportSnapshot, MatchedWakeKeys

\* Bg takes a removed head alone: a removed import entry.
THEOREM BeginRowRemoved ==
  ASSUME Ty, WRel, WRelP, IKq, IKp, B!BeginRow, UNCHANGED Sm!vars, ~KeptW(Head(bwire))
  PROVE  /\ WRel' /\ WRelP' /\ IKq' /\ IKp'
         /\ bdpc' = "start" /\ bdlab' # "reg"
         /\ bdlab' = "imp" => bdrid' \notin KI
<1>0. /\ Sq(bwire) /\ Sq(swire) /\ Sq(biq) /\ Sq(brq) BY TySel
<1>1. /\ bdpc = "idle" /\ bwire # <<>> /\ bwire' = Tail(bwire)
      /\ bdpc' = "start" /\ bdlab' = Head(bwire).tag
      /\ bdrid' = (IF Head(bwire).tag = "imp" THEN Head(biq) ELSE Head(brq)).id
      /\ UNCHANGED <<biq, brq, bimp, breg>>
  BY B!BeginRowQ
<1>2. UNCHANGED <<swire, siq, srq, sdpc, sdlab, simp, sreg>>
  BY DEF Sm!vars, Sm!callerV, Sm!clientV, Sm!joinV
<1>3. Sm!SelI' = Sm!SelI /\ Sm!SelR' = Sm!SelR BY <1>2 DEF Sm!SelI, Sm!SelR
<1>4. WW!WR(Tail(bwire), swire) BY <1>0, <1>1, SqIs, WW!WRHeadD DEF WRel, KeptW
<1>5. /\ B!SelI = biq /\ B!SelR = brq /\ B!WI!WR(bwire, biq)
  BY <1>1 DEF Ty, B!Al, B!SelI, B!SelR
<1>6. Head(bwire).tag # "reg" BY DEF KeptW
<1>7. B!SelR' = brq BY <1>1, <1>6 DEF B!SelR
<1>8. CASE Head(bwire).tag = "imp"
  <2>1. biq # <<>> /\ Head(bwire).json[1][2][2] = Head(biq).key
    BY <1>0, <1>1, <1>5, <1>8, SqIs, B!WI!WRHeadK
  <2>2. Head(biq).key \notin KK BY <2>1, <1>8 DEF KeptW
  <2>3. WQ!WR(Tail(biq), Sm!SelI) BY <2>1, <2>2, <1>0, <1>5, TySel, SqIs, WQ!WRHeadD DEF WRel
  <2>4. Head(biq).id \notin KI BY <2>1, <2>2, <1>0, <1>5, IKeTail DEF IKq, IKe
  <2>5. B!SelI' = Tail(biq) BY <1>1, <1>8 DEF B!SelI
  <2>6. IKq' BY <2>1, <2>5, <1>0, <1>5, IKeTail DEF IKq
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>7, <1>8, <2>3, <2>4, <2>5, <2>6
           DEF WRel, WRelP, IKp
<1>9. CASE Head(bwire).tag # "imp"
  <2>1. B!SelI' = biq BY <1>1, <1>9 DEF B!SelI
  <2>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>9, <2>1 DEF WRel, WRelP, IKq, IKp
<1>. QED BY <1>8, <1>9

---- \* Other steps

\* Each run takes a step that moves no wire entry and no queued row, or
\* does not move: the transport relation holds. With no caller step, the
\* producer relation holds too.
THEOREM OtherKeeps ==
  ASSUME Ty, WRel, IKq, B!CaseP, Sm!CaseP, B!QOther, Sm!QOther
  PROVE  /\ WRel' /\ IKq'
         /\ (WRelP /\ IKp /\ UNCHANGED <<bimp, breg, simp, sreg>>) => WRelP' /\ IKp'
<1>1. bwire' = bwire /\ B!SelI' = B!SelI /\ B!SelR' = B!SelR BY B!QKeep DEF Ty
<1>2. swire' = swire /\ Sm!SelI' = Sm!SelI /\ Sm!SelR' = Sm!SelR BY Sm!QKeep DEF Ty
<1>. QED BY <1>1, <1>2 DEF WRel, IKq, WRelP, IKp

====
