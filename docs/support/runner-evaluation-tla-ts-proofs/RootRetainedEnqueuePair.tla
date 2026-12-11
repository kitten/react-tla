---- MODULE RootRetainedEnqueuePair ----
EXTENDS RootRetainedFlush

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

Sm == INSTANCE RootRetainedFlush WITH Pool <- Pool, NF <- SmallNF,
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

\* Only the root tail's encoded cells are compared. Neither preceding
\* queue entries nor the complete scheduler projections are related.
RetainedQueuedRows(sel) ==
  /\ RootTail /\ Sm!RootTail
  /\ \A j \in Ord!Keep(sel) :
       LET g == Ord!Sg(NF,in,sel)
           a == Ord!Pos(sel)[j]
       IN /\ QueuedText[j][2][2] \in DOMAIN g
          /\ Sm!QueuedText[a] =
               <<Ord!Slot(a),C!B!ById(g[QueuedText[j][2][2]])>>

\* Both producer edges are premises. Only the appended rows are related
\* by Pos and Sg, not the surrounding queues or any downstream state.
THEOREM PairedRetainedRootEnqueue ==
  ASSUME CP, HI, CallerStep, C!E7687, WalkSync, CallerLedger,
         Sq(imp), Sq(reg), CursorBound,
         Sm!CP, Sm!HI, Sm!CallerStep, Sm!C!E7687, Sm!WalkSync, Sm!CallerLedger,
         Sm!Sq(simp), Sm!Sq(sreg), Sm!CursorBound,
         NEW sel, Ord!Ordered(NF,sel), DOMAIN sel = Ord!Idx(SmallNF),
         RetainedPrefix(NF,in,sel,rcur,rtoks,SmallBefore)
  PROVE /\ EnqueueResult /\ Sm!EnqueueResult
        /\ RetainedQueuedRows(sel)'
        /\ rcur = NF+1 /\ srcur = SmallNF+1
        /\ RetainedPrefix(NF,in',sel,rcur',rtoks',SmallAfter)
        /\ \A j \in Ord!Keep(sel) :
             LET g == Ord!Sg(NF,in,sel)
                 a == Ord!Pos(sel)[j]
             IN /\ AppendedText[j][2][2] \in DOMAIN g
                /\ Sm!AppendedText[a] =
                     <<Ord!Slot(a),C!B!ById(g[AppendedText[j][2][2]])>>
<1>1. Completed(rcur,rtoks) /\ Completed(srcur,srtoks)
  BY DEF RetainedPrefix, SmallBefore
<1>2. Sm!Completed(srcur,srtoks)
  BY <1>1 DEF Completed, Sm!Completed, CompletedSlots, Sm!CompletedSlots,
    Ord!Slot, Sm!Ord!Slot, C!B!ById, Sm!C!B!ById
<1>a. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>3. Sm!EnqueueResult /\ srcur = SmallNF+1
       /\ Sm!AppendedText = Sm!TokenRow(SmallNF,srtoks)
  BY <1>2, <1>a, Sm!LiveRootEnqueue
<1>4. Sm!AppendedText = TokenRow(SmallNF,srtoks)
  BY <1>3 DEF Sm!TokenRow, TokenRow, Sm!TokenCell, TokenCell, Sm!Ord!Slot, Ord!Slot
<1>5. EnqueueResult /\ rcur = NF+1 /\ AppendedText = TokenRow(NF,rtoks)
  BY <1>1, LiveRootEnqueue
<1>6. NF \in Nat BY DEF CP
<1>7. DOMAIN sel = 1 .. SmallNF BY DEF Ord!Idx
<1>8. RetainedPrefix(NF,in,sel,NF+1,rtoks,SmallBefore) BY <1>5
<1>9. \A j \in Ord!Keep(sel) :
        LET g == Ord!Sg(NF,in,sel)
            a == Ord!Pos(sel)[j]
        IN /\ AppendedText[j][2][2] \in DOMAIN g
           /\ Sm!AppendedText[a] =
                <<Ord!Slot(a),C!B!ById(g[AppendedText[j][2][2]])>>
  BY <1>4, <1>5, <1>6, <1>a, <1>7, <1>8, ExhaustedProjection DEF SmallBefore
<1>10. RetainedPrefix(NF,in',sel,rcur',rtoks',SmallAfter)
  BY <1>3, <1>5 DEF EnqueueResult, Sm!EnqueueResult, SmallBefore, SmallAfter
<1>11. RetainedQueuedRows(sel)'
  BY <1>3, <1>5, <1>9 DEF EnqueueResult, Sm!EnqueueResult, RetainedQueuedRows
<1>. QED BY <1>3, <1>5, <1>9, <1>10, <1>11

\* Each pair of live edges is supplied separately. The intermediate
\* relation is a state predicate, not a lockstep scheduling claim.
THEOREM PairedRetainedRootComplete ==
  ASSUME Sm!CP, NF \in Nat, SmallNF \in Nat,
         WalkSync, CallerLedger, Sq(imp), Sq(reg), CallerStep, C!E7821,
         Sm!WalkSync, Sm!CallerLedger, Sm!Sq(simp), Sm!Sq(sreg),
         Sm!CallerStep, Sm!C!E7821,
         NEW sel, RetainedQueuedRows(sel)
  PROVE CompleteResult /\ Sm!CompleteResult /\ RetainedQueuedRows(sel)'
<1>1. RootTail /\ Sm!RootTail BY DEF RetainedQueuedRows
<1>2. CompleteResult BY <1>1, LiveRootComplete
<1>a. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>3. Sm!CompleteResult BY <1>1, <1>a, Sm!LiveRootComplete
<1>4. RetainedQueuedRows(sel)'
  BY <1>2, <1>3 DEF RetainedQueuedRows, CompleteResult, Sm!CompleteResult
<1>. QED BY <1>2, <1>3, <1>4

THEOREM PairedRetainedRootExpose ==
  ASSUME Sm!CP, rdone, WalkSync, CallerLedger, Sq(imp), Sq(reg), EndWalk,
         srdone, Sm!WalkSync, Sm!CallerLedger, Sm!Sq(simp), Sm!Sq(sreg), Sm!EndWalk,
         NEW sel, RetainedQueuedRows(sel)
  PROVE ExposeResult /\ Sm!ExposeResult /\ RetainedQueuedRows(sel)'
<1>1. RootTail /\ Sm!RootTail BY DEF RetainedQueuedRows
<1>2. ExposeResult BY <1>1, LiveRootExpose
<1>a. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>3. Sm!ExposeResult BY <1>1, <1>a, Sm!LiveRootExpose
<1>4. RetainedQueuedRows(sel)'
  BY <1>2, <1>3 DEF RetainedQueuedRows, ExposeResult, Sm!ExposeResult
<1>. QED BY <1>2, <1>3, <1>4

RetainedCellText(sel, source, big, small) ==
  \A j \in Ord!Keep(sel) :
    LET g == Ord!Sg(NF,source,sel)
        a == Ord!Pos(sel)[j]
    IN /\ big[j][2][2] \in DOMAIN g
       /\ small[a] = <<Ord!Slot(a),C!B!ById(g[big[j][2][2]])>>

\* Both guards and both actual writes are premises. Capacity choices are
\* independent. Only the two appended entries are compared.
THEOREM PairedRetainedRootFlush ==
  ASSUME Sm!CP, NF \in Nat,
         RootAtHead, RegReady, FlushReg, Completed(NF+1,QueuedRoot.toks),
         Sq(imp), Sq(reg), Sq(wire), SchedulePending, rdone <=> rs = "done",
         Sm!RootAtHead, Sm!RegReady, Sm!FlushReg, Sm!Completed(SmallNF+1,Sm!QueuedRoot.toks),
         Sm!Sq(simp), Sm!Sq(sreg), Sm!Sq(swire), Sm!SchedulePending, srdone <=> srs = "done",
         NEW sel, RetainedQueuedRows(sel)
  PROVE /\ RootFlushResult /\ Sm!RootFlushResult
        /\ RootWrite.tag = "reg" /\ Sm!RootWrite.tag = "reg"
        /\ RetainedCellText(sel, in, RootWrite.json, Sm!RootWrite.json)
<1>1. RootTail /\ Sm!RootTail BY DEF RetainedQueuedRows
<1>2. RootFlushResult BY <1>1, LiveRetainedRootFlush
<1>3. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>4. Sm!RootFlushResult BY <1>1, <1>3, Sm!LiveRetainedRootFlush
<1>5. /\ RootWrite = [tag |-> "reg", json |-> QueuedText]
      /\ Sm!RootWrite = [tag |-> "reg", json |-> Sm!QueuedText]
  BY <1>2, <1>4 DEF RootFlushResult, Sm!RootFlushResult
<1>. QED BY <1>2, <1>4, <1>5 DEF RetainedQueuedRows, RetainedCellText

\* Supply the write receipts by value and the heads at the later
\* read sample. The source input for Sg is the one at the write.
THEOREM PairedRetainedRootReadCapture ==
  ASSUME HI, Capture, BeginRow, Sm!CP, Sm!HI, Sm!Capture, Sm!BeginRow,
         NEW sel, NEW source, NEW big, NEW small,
         WrittenRootCell(big), Sm!WrittenRootCell(small),
         Head(wire) = big, Head(swire) = small,
         RetainedCellText(sel, source, big.json, small.json)
  PROVE /\ RootReadCapture(big) /\ Sm!RootReadCapture(small)
        /\ RetainedCellText(sel, source, craw', scraw')
        /\ RetainedCellText(sel, source, EncRowH(chead'), Sm!EncRowH(schead'))
<1>1. RootReadCapture(big) BY LiveRootReadCapture
<1>a. SmallNF \in Nat \ {0} /\ Sm!Cardinality(Pool) <= 3 BY DEF Sm!CP
<1>2. Sm!RootReadCapture(small) BY <1>a, Sm!LiveRootReadCapture
<1>3. /\ craw' = big.json /\ scraw' = small.json
      /\ EncRowH(chead') = big.json /\ Sm!EncRowH(schead') = small.json
  BY <1>1, <1>2 DEF RootReadCapture, Sm!RootReadCapture
<1>. QED BY <1>1, <1>2, <1>3

====
