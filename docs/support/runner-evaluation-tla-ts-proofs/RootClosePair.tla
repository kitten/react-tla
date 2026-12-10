---- MODULE RootClosePair ----
EXTENDS RootCloseProj, WireFlushFollow

\* Q60: no finite reduction is justified for the live two-run edge
\* and producer projection. Compose symbolic H lemmas instead.
BP == INSTANCE RootPendingRun WITH Pool <- Pool, NF <- NFb,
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
SP == INSTANCE RootPendingRun WITH Pool <- Pool, NF <- NFs,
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


pairV == <<BP!vars, SP!vars>>

ProjectedClose == brdone /\ bpend' = 0 /\ simp = <<>> /\ sreg = <<>>
DriverProjection == BP!FreshFlushClose /\ Ty /\ WRelP => ProjectedClose

LEMMA ProjectAccountedClose ==
  ASSUME BP!FreshFlushClose, BP!ProducerCloseAccounted, Ty, WRelP
  PROVE ProjectedClose
<1>1. IdleCount(bpend, brdone, bimp, breg)
  BY BP!EmptySq, LinkConst DEF BP!Cardinality, Cardinality, BP!ProducerCloseAccounted, IdleCount
<1>2. bpend = 0 /\ bpend' = 0 BY DEF BP!ProducerCloseAccounted
<1>. QED BY <1>1, <1>2, ZeroCloseProjection DEF ProjectedClose

\* The projection relation and its typing are tested at the close edge,
\* not asserted invariant. The follower need not step on that edge.
THEOREM DriverProjectionSpec ==
  ASSUME BP!CP
  PROVE BP!Spec => [][DriverProjection]_pairV
<1>1. BP!Spec => [][BP!FreshFlushClose => BP!ProducerCloseAccounted]_BP!vars
  BY BP!ProducerCloseSpec, LinkConst DEF BP!Cardinality, Cardinality
<1>2. UNCHANGED BP!vars => ~BP!FreshFlushClose
  BY DEF BP!vars, BP!schedV, BP!FreshFlushClose
<1>. QED BY <1>1, <1>2, ProjectAccountedClose, PTL DEF DriverProjection

LEMMA FollowerEmptyCount ==
  ASSUME SP!CallerLedger, scpc = "idle", simp = <<>>, sreg = <<>>
  PROVE spend = (IF srdone THEN 0 ELSE 1)
BY SP!EmptySq, LinkConst DEF SP!Cardinality, Cardinality, SP!CallerLedger, SP!RawPending, SP!RootDebt, SP!PendingReservation

\* S!FlushEnd itself can reset without closing. The destination here
\* is dest, not the flush-local fd. Freshness adds the pre-status test.
FollowerCloseGuard ==
  scpc = "idle" /\ sph = "end" /\ sdest /\ sst # "closed" /\ srdone
FollowerCloseResult ==
  sst' = "closed" /\ sdest' = FALSE /\ sph' = "idle" /\ sjob' = "none" /\ sfd' = FALSE

LEMMA FollowerFreshGuard ==
  ASSUME SP!CallerLedger, simp = <<>>, sreg = <<>>
  PROVE SP!FreshFlushClose => FollowerCloseGuard /\ FollowerCloseResult
<1>1. SP!FreshFlushClose => scpc = "idle" /\ sph = "end"
  BY DEF SP!FreshFlushClose, SP!Sched, SP!S!FlushEnd
<1>2. SP!FreshFlushClose => spend = 0 /\ sdest /\ FollowerCloseResult
  BY <1>1 DEF SP!FreshFlushClose, SP!S!FlushEnd, SP!K, FollowerCloseResult
<1>. QED BY <1>1, <1>2, FollowerEmptyCount DEF FollowerCloseGuard, SP!FreshFlushClose

\* Full local successor, including the H scheduler ghosts. This is
\* a specification of the witness, not temporal arrival at its guard.
FollowerCloseWitness ==
  /\ FollowerCloseResult
  /\ UNCHANGED <<SP!callerV, SP!clientV, SP!joinV, spiped, sbatch, spinged,
                 sfirstQ, sopenQ, swMic, swMac, sresQ, srs, smodel, smode,
                 sresd, sncap, searly, sseen, swres, sflowBy, sdrainW, sheld>>
  /\ sskip' = {}

LEMMA FollowerWitness ==
  ASSUME SP!CallerLedger, simp = <<>>, sreg = <<>>
  PROVE SP!FreshFlushClose <=> FollowerCloseGuard /\ FollowerCloseWitness
<1>1. SP!FreshFlushClose => FollowerCloseGuard /\ FollowerCloseResult
  BY FollowerFreshGuard
<1>2. FollowerCloseGuard => spend = 0
  BY FollowerEmptyCount DEF FollowerCloseGuard
<1>3. FollowerCloseGuard /\ FollowerCloseWitness => SP!S!FlushEnd
  BY <1>2 DEF FollowerCloseGuard, FollowerCloseWitness, FollowerCloseResult,
              SP!S!FlushEnd, SP!K, SP!SI, SP!SR, SP!SS, SP!callerV
<1>4. SP!FreshFlushClose => FollowerCloseWitness
  BY <1>1 DEF SP!FreshFlushClose, FollowerCloseGuard, FollowerCloseWitness,
              SP!S!FlushEnd, SP!Sched, SP!FlushStart, FollowerCloseResult
<1>5. FollowerCloseGuard /\ FollowerCloseWitness => SP!Sched
  BY <1>3 DEF FollowerCloseGuard, FollowerCloseWitness, FollowerCloseResult,
              SP!Sched, SP!FlushStart
<1>. QED BY <1>1, <1>3, <1>4, <1>5 DEF SP!FreshFlushClose, FollowerCloseGuard,
              FollowerCloseWitness, FollowerCloseResult

THEOREM FollowerProjectionSpec ==
  ASSUME BP!CP, SP!CP
  PROVE BP!Spec /\ SP!Spec =>
    [][BP!FreshFlushClose /\ Ty /\ WRelP =>
        (SP!FreshFlushClose <=> FollowerCloseGuard /\ FollowerCloseWitness)]_pairV
<1>1. BP!Spec => [][DriverProjection]_pairV BY DriverProjectionSpec
<1>2. SP!Spec => []SP!CallerLedger
  BY SP!CallerLedgerSpec, LinkConst DEF SP!Cardinality, Cardinality
<1>3. UNCHANGED pairV => ~BP!FreshFlushClose
  BY DEF pairV, BP!vars, BP!schedV, BP!FreshFlushClose
<1>. QED BY <1>1, <1>2, <1>3, FollowerWitness, PTL DEF DriverProjection, ProjectedClose

\* A kept producer head rules out closed on the detached follower.
\* This only removes the status obstruction, not the other flow guards
\* or the need for a scheduler move.
THEOREM FollowerKeptHeadNotClosed ==
  ASSUME SP!CP
  PROVE SP!Spec => [](Ty /\ WRelP /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK =>
                       sst # "closed")
<1>1. SP!Spec => []SP!ClosedQueues
  BY SP!ClosedQueuesSpec, LinkConst DEF SP!Cardinality, Cardinality
<1>2. Ty /\ WRelP /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK => simp # <<>>
  BY KeptImportHead
<1>3. SP!ClosedQueues /\ (Ty /\ WRelP /\ bimp # <<>> /\ Head(bimp).ref[2] \in KK) =>
        sst # "closed"
  BY <1>2 DEF SP!ClosedQueues
<1>. QED BY <1>1, <1>3, PTL

====
