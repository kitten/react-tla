---- MODULE RootFixedRunVocabulary ----
EXTENDS RootListProj

\* Pair each fixed-run endpoint with the product run on the same carrier.
\* Only the authored input and row extend the RootRow substitutions.
\* These are exact tuple and action equalities, not a proof of Init,
\* Next, or temporal theorem transport. No Q60 cutoff is used.

CONSTANTS BigInput, SmallInput

BigRun == INSTANCE RootFixedRun WITH Pool <- Pool, NF <- NFb,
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
          drainW <- bdrainW, held <- bheld,
          AuthoredInput <- BigInput, AuthoredRow <- BR

LEMMA BigRunVars == B!vars = BigRun!vars
BY DEF B!vars, BigRun!vars, B!callerV, BigRun!callerV, B!schedV, BigRun!schedV,
       B!clientV, BigRun!clientV, B!dstate, BigRun!dstate, B!dlocals, BigRun!dlocals,
       B!dwake, BigRun!dwake, B!joinV, BigRun!joinV, B!ghostV, BigRun!ghostV

LEMMA BigRunBeginRead == B!BeginRead <=> BigRun!BeginRead
BY DEF B!BeginRead, BigRun!BeginRead, B!Root, BigRun!Root, B!D!Root, BigRun!D!Root,
       B!SnapC, BigRun!SnapC, B!callerV, BigRun!callerV, B!schedV, BigRun!schedV,
       B!dstate, BigRun!dstate, B!dwake, BigRun!dwake, B!ghostV, BigRun!ghostV

LEMMA BigRunBeginRow == B!BeginRow <=> BigRun!BeginRow
BY DEF B!BeginRow, BigRun!BeginRow, B!SnapC, BigRun!SnapC, B!callerV, BigRun!callerV,
       B!schedV, BigRun!schedV, B!dstate, BigRun!dstate, B!dwake, BigRun!dwake

LEMMA BigRunEndClient == B!EndClient <=> BigRun!EndClient
BY DEF B!EndClient, BigRun!EndClient, B!ResetLocals, BigRun!ResetLocals, B!NoneV, BigRun!NoneV,
       B!D!None, BigRun!D!None, B!D!Ids, BigRun!D!Ids, B!callerV, BigRun!callerV,
       B!schedV, BigRun!schedV, B!dstate, BigRun!dstate, B!joinV, BigRun!joinV,
       B!ghostV, BigRun!ghostV

LEMMA BigRunFinished == B!Finished <=> BigRun!Finished
BY DEF B!Finished, BigRun!Finished, B!Quiet, BigRun!Quiet, B!vars, BigRun!vars,
       B!callerV, BigRun!callerV, B!schedV, BigRun!schedV, B!clientV, BigRun!clientV,
       B!dstate, BigRun!dstate, B!dlocals, BigRun!dlocals, B!dwake, BigRun!dwake,
       B!joinV, BigRun!joinV, B!ghostV, BigRun!ghostV

LEMMA BigRunP1344 == B!P1344 <=> BigRun!P1344
BY DEF B!P1344, BigRun!P1344, B!NoneV, BigRun!NoneV, B!D!None, BigRun!D!None,
       B!dwake, BigRun!dwake

LEMMA BigRunP2357 == B!P2357 <=> BigRun!P2357
BY DEF B!P2357, BigRun!P2357, B!D!NullV, BigRun!D!NullV, B!D!A!NullV, BigRun!D!A!NullV,
       B!dwake, BigRun!dwake

LEMMA BigRunRowEdges ==
  (B!BeginRow \/ B!BeginRead \/ B!EndClient)
    <=> (BigRun!BeginRow \/ BigRun!BeginRead \/ BigRun!EndClient)
BY BigRunBeginRow, BigRunBeginRead, BigRunEndClient

SmallRun == INSTANCE RootFixedRun WITH Pool <- Pool, NF <- NFs,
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
          drainW <- sdrainW, held <- sheld,
          AuthoredInput <- SmallInput, AuthoredRow <- SR

LEMMA SmallRunVars == Sm!vars = SmallRun!vars
BY DEF Sm!vars, SmallRun!vars, Sm!callerV, SmallRun!callerV, Sm!schedV, SmallRun!schedV,
       Sm!clientV, SmallRun!clientV, Sm!dstate, SmallRun!dstate, Sm!dlocals, SmallRun!dlocals,
       Sm!dwake, SmallRun!dwake, Sm!joinV, SmallRun!joinV, Sm!ghostV, SmallRun!ghostV

LEMMA SmallRunBeginRead == Sm!BeginRead <=> SmallRun!BeginRead
BY DEF Sm!BeginRead, SmallRun!BeginRead, Sm!Root, SmallRun!Root, Sm!D!Root, SmallRun!D!Root,
       Sm!SnapC, SmallRun!SnapC, Sm!callerV, SmallRun!callerV, Sm!schedV, SmallRun!schedV,
       Sm!dstate, SmallRun!dstate, Sm!dwake, SmallRun!dwake, Sm!ghostV, SmallRun!ghostV

LEMMA SmallRunBeginRow == Sm!BeginRow <=> SmallRun!BeginRow
BY DEF Sm!BeginRow, SmallRun!BeginRow, Sm!SnapC, SmallRun!SnapC, Sm!callerV, SmallRun!callerV,
       Sm!schedV, SmallRun!schedV, Sm!dstate, SmallRun!dstate, Sm!dwake, SmallRun!dwake

LEMMA SmallRunEndClient == Sm!EndClient <=> SmallRun!EndClient
BY DEF Sm!EndClient, SmallRun!EndClient, Sm!ResetLocals, SmallRun!ResetLocals,
       Sm!NoneV, SmallRun!NoneV, Sm!D!None, SmallRun!D!None, Sm!D!Ids, SmallRun!D!Ids,
       Sm!callerV, SmallRun!callerV, Sm!schedV, SmallRun!schedV, Sm!dstate, SmallRun!dstate,
       Sm!joinV, SmallRun!joinV, Sm!ghostV, SmallRun!ghostV

LEMMA SmallRunFinished == Sm!Finished <=> SmallRun!Finished
BY DEF Sm!Finished, SmallRun!Finished, Sm!Quiet, SmallRun!Quiet, Sm!vars, SmallRun!vars,
       Sm!callerV, SmallRun!callerV, Sm!schedV, SmallRun!schedV, Sm!clientV, SmallRun!clientV,
       Sm!dstate, SmallRun!dstate, Sm!dlocals, SmallRun!dlocals, Sm!dwake, SmallRun!dwake,
       Sm!joinV, SmallRun!joinV, Sm!ghostV, SmallRun!ghostV

LEMMA SmallRunP1344 == Sm!P1344 <=> SmallRun!P1344
BY DEF Sm!P1344, SmallRun!P1344, Sm!NoneV, SmallRun!NoneV, Sm!D!None, SmallRun!D!None,
       Sm!dwake, SmallRun!dwake

LEMMA SmallRunP2357 == Sm!P2357 <=> SmallRun!P2357
BY DEF Sm!P2357, SmallRun!P2357, Sm!D!NullV, SmallRun!D!NullV, Sm!D!A!NullV, SmallRun!D!A!NullV,
       Sm!dwake, SmallRun!dwake

LEMMA SmallRunRowEdges ==
  (Sm!BeginRow \/ Sm!BeginRead \/ Sm!EndClient)
    <=> (SmallRun!BeginRow \/ SmallRun!BeginRead \/ SmallRun!EndClient)
BY SmallRunBeginRow, SmallRunBeginRead, SmallRunEndClient

====
