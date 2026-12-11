---- MODULE RootRetainedStorePair ----
EXTENDS RootRetainedPrefix

CONSTANT SmallNF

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

Sm == INSTANCE RootRetainedPrefix WITH Pool <- Pool, NF <- SmallNF,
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

SmallBefore == <<sin, srcur, srtoks>>
SmallAfter == <<sin', srcur', srtoks'>>

\* Interpret the smaller run's StoreBoundary in the shared token and cut
\* vocabulary used by the retained-prefix projection.
LEMMA SmallStoreBoundary ==
  ASSUME Sm!CP, Sm!TokenSource, Sm!OccurrenceIds, Sm!C!R3686,
         Completed(srcur,srtoks)
  PROVE /\ Ord!ExactWritten(sin,sws,srcur)
        /\ stok = C!B!ById(sws[Ord!Symbol(sin,srcur)])
        /\ SmallAfter = <<sin,srcur+1,srtoks \cup {<<Ord!Slot(srcur),stok>>}>>
<1>1. Sm!Completed(srcur,srtoks)
  BY DEF Completed, Sm!Completed,
    CompletedSlots, Sm!CompletedSlots, Ord!Slot, Sm!Ord!Slot, C!B!ById, Sm!C!B!ById
<1>a. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>2. /\ srcur' = srcur + 1 /\ sin' = sin
       /\ Sm!Ord!ExactWritten(sin,sws,srcur)
       /\ stok = Sm!C!B!ById(sws[Sm!Ord!Symbol(sin,srcur)])
       /\ srtoks' = srtoks \cup {<<Sm!Ord!Slot(srcur),stok>>}
  BY <1>1, <1>a, Sm!StoreBoundary
<1>3. Ord!ExactWritten(sin,sws,srcur)
  BY ONLY <1>2 DEF Ord!ExactWritten, Sm!Ord!ExactWritten, Ord!Prefix, Sm!Ord!Prefix,
    Ord!FirstAt, Sm!Ord!FirstAt, Ord!RankAt, Sm!Ord!RankAt,
    Ord!Symbol, Sm!Ord!Symbol, Ord!SourceSym, Sm!Ord!SourceSym,
    Ord!Desc, Sm!Ord!Desc, Ord!Idx, Sm!Ord!Idx, Ord!Slot, Sm!Ord!Slot,
    Ord!Cardinality, Sm!Ord!Cardinality
<1>4. /\ stok = C!B!ById(sws[Ord!Symbol(sin,srcur)])
       /\ SmallAfter = <<sin,srcur+1,srtoks \cup {<<Ord!Slot(srcur),stok>>}>>
  BY <1>2 DEF SmallAfter, Ord!Symbol, Sm!Ord!Symbol, Ord!SourceSym, Sm!Ord!SourceSym,
    Ord!Desc, Sm!Ord!Desc, Ord!Slot, Sm!Ord!Slot, C!B!ById, Sm!C!B!ById
<1>. QED BY <1>3, <1>4

\* Both store actions are supplied. The prefix relates only their token
\* projections, and their written maps are at the pre-store cursors.
THEOREM PairedRetainedSlotStore ==
  ASSUME CP, TokenSource, OccurrenceIds, C!R3686,
         Sm!CP, Sm!TokenSource, Sm!OccurrenceIds, Sm!C!R3686,
         NEW sel, Ord!Input(NF,Pool,in), Ord!Ordered(NF,sel),
         DOMAIN sel = Ord!Idx(SmallNF), Ord!FirstClosed(NF,in,sel),
         rcur \in Ord!Keep(sel),
         RetainedPrefix(NF,in,sel,rcur,rtoks,SmallBefore)
  PROVE /\ rcur' = rcur + 1
        /\ srcur = Ord!Pos(sel)[rcur] /\ srcur' = srcur + 1
        /\ Ord!ExactWritten(sin,sws,srcur)
        /\ tok[2] \in DOMAIN Ord!Sg(NF,in,sel)
        /\ stok[2] = Ord!Sg(NF,in,sel)[tok[2]]
        /\ RetainedPrefix(NF,in',sel,rcur',rtoks',SmallAfter)
<1>1. Completed(srcur,srtoks) BY DEF RetainedPrefix, SmallBefore
<1>2. /\ Ord!ExactWritten(sin,sws,srcur)
       /\ stok = C!B!ById(sws[Ord!Symbol(sin,srcur)])
       /\ SmallAfter = <<sin,srcur+1,srtoks \cup {<<Ord!Slot(srcur),stok>>}>>
  BY <1>1, SmallStoreBoundary
<1>3. SmallNF \in Nat BY DEF Sm!CP
<1>4. StoreProjectionFits(sel,SmallBefore,SmallNF,sws,stok,SmallAfter)
  BY <1>2, <1>3 DEF StoreProjectionFits, SmallBefore
<1>5. StoreProjectionDone(sel,SmallBefore,stok,SmallAfter)
  BY <1>4, RetainedStoreProjection
<1>. QED BY <1>2, <1>5 DEF StoreProjectionDone, SmallBefore, SmallAfter
====
