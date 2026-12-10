---- MODULE RootAllocatedRead ----
EXTENDS RootParsePhase

BA == INSTANCE RootLiveAllocation WITH Pool <- Pool, NF <- NFb,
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
SA == INSTANCE RootLiveAllocation WITH Pool <- Pool, NF <- NFs,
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

\* The root rows carry reference IDs, not registry text. Pair their
\* retained producer allocations at each kept reference, renaming the
\* ID with sg and the text independently with vr.
PairedAllocation(i,k) == BA!HasPair(i,k) /\ SA!HasPair(sg[i],vr[k])
FieldAllocation(j) == \E k : PairedAllocation(Key(j),k)

\* PNext interleaves producers, so the append witnesses need not be on
\* the same edge. These lemmas seed the retained facts at either append.
LEMMA BgAppend ==
  ASSUME BA!C!B!L5371, BA!Rank
  PROVE /\ bimp' = Append(bimp,BA!C!B!SymRow(bsid,bname))
        /\ BA!HasPair(bsid,bname)'
BY DEF BA!C!B!L5371, BA!Rank, BA!Reserved, BA!HasPair, BA!Allocation

LEMMA SmAppend ==
  ASSUME SA!C!B!L5371, SA!Rank
  PROVE /\ simp' = Append(simp,SA!C!B!SymRow(ssid,sname))
        /\ SA!HasPair(ssid,sname)'
BY DEF SA!C!B!L5371, SA!Rank, SA!Reserved, SA!HasPair, SA!Allocation

\* The inclusion premises are the step facts of the two instances of
\* LiveAllocation. They retain pairs across either producer's steps.
LEMMA RetainPairedAllocation ==
  ASSUME NEW i, NEW k, PairedAllocation(i,k),
         BA!Allocation \subseteq BA!Allocation', SA!Allocation \subseteq SA!Allocation'
  PROVE PairedAllocation(i,k)'
BY DEF PairedAllocation, BA!HasPair, SA!HasPair

ReadEquality ==
  /\ Sm!D!KeyOf(SKey) = vr[B!D!KeyOf(bprow[bpi][2][2])]
  /\ spv'[pos[bpi]] = Sm!D!SymV(vr[bpv'[bpi].c])

LEMMA PairedFixedRead ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, Joint, bdpc = "P2821",
         BA!InitGuard, SA!InitGuard, BA!RvVI, SA!RvVI,
         BA!InstalledAllocation, SA!InstalledAllocation, BA!Unique, SA!Unique,
         FieldAllocation(bpi)
  PROVE ReadEquality
<1>1. SmallInit BY DEF SmallInit, SA!InitGuard, SA!FieldId, SKey
<1>2. /\ bpi \in kept /\ sdpc = "P2821" /\ spi = pos[bpi]
        /\ bpi \in 1 .. NFb /\ spi \in 1 .. NFs
  BY <1>1, PairedWriteGuard
<1>3. BA!FieldId = Key(bpi) /\ SA!FieldId = sg[Key(bpi)] /\ SA!FieldId = SKey
  BY <1>2, KeptAlignment DEF FP, Key, SKey, BA!FieldId, SA!FieldId
<1>4. BA!FieldId \in BA!SymH /\ SA!FieldId \in SA!SymH
  BY <1>2, <1>3 DEF BA!RvVI, SA!RvVI, BA!RvRow, SA!RvRow, BA!RvField, SA!RvField,
                     BA!FieldId, SA!FieldId
<1>5. PICK k : BA!HasPair(Key(bpi),k) /\ SA!HasPair(sg[Key(bpi)],vr[k])
  BY DEF FieldAllocation, PairedAllocation
<1>6. bpi \in DOMAIN bpv /\ spi \in DOMAIN spv
  BY <1>2 DEF BA!RvVI, SA!RvVI, BA!RvDom, SA!RvDom
<1>7. bcs[BA!FieldId] = "init" /\ scs[SA!FieldId] = "init"
  BY <1>2 DEF BA!InitGuard, SA!InitGuard
<1>8. <<BA!FieldId,B!D!KeyOf(BA!FieldId)>> \in BA!Allocation
  BY <1>4, <1>7 DEF BA!InstalledAllocation, BA!AllocatedKey, B!D!KeyOf, BA!D!KeyOf
<1>9. <<SA!FieldId,Sm!D!KeyOf(SA!FieldId)>> \in SA!Allocation
  BY <1>4, <1>7 DEF SA!InstalledAllocation, SA!AllocatedKey, Sm!D!KeyOf, SA!D!KeyOf
<1>b. B!D!KeyOf(BA!FieldId) = k /\ Sm!D!KeyOf(SA!FieldId) = vr[k]
  BY <1>3, <1>5, <1>8, <1>9 DEF BA!HasPair, SA!HasPair, BA!Unique, SA!Unique
<1>c. bcval[BA!FieldId] = [k |-> "sym", c |-> k]
      /\ scval[SA!FieldId] = [k |-> "sym", c |-> vr[k]]
  BY <1>4, <1>7, <1>b DEF BA!RvVI, SA!RvVI, BA!RvSym, SA!RvSym,
                         BA!D!SymV, SA!D!SymV, B!D!KeyOf, Sm!D!KeyOf
<1>d. bpv' = [bpv EXCEPT ![bpi] = bcval[bprow[bpi][2][2]]]
      /\ spv' = [spv EXCEPT ![spi] = scval[SKey]]
  BY <1>2, Inst, B!RvP2821, Sm!RvP2821 DEF Joint, SKey
<1>. QED BY <1>2, <1>3, <1>6, <1>b, <1>c, <1>d
  DEF ReadEquality, BA!FieldId, Sm!D!SymV

\* Only source descriptions are related by vr. RowP/KeptAlignment
\* supply the field map and ID renaming, independently of this premise.
KeptSources ==
  \A j \in kept : sin[SA!A!Order[pos[j]]].c = vr[bin[BA!A!Order[j]].c]

ReadSources ==
  /\ bdpc = "P2821" => BA!SourcePair(BA!A!Order[bpi], BA!FieldId)
  /\ sdpc = "P2821" => SA!SourcePair(SA!A!Order[spi], SA!FieldId)

LEMMA PairedAuthoredAllocation ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, Joint, bdpc = "P2821",
         SA!InitGuard, KeptSources, ReadSources
  PROVE FieldAllocation(bpi)
<1>1. SmallInit BY DEF SmallInit, SA!InitGuard, SA!FieldId, SKey
<1>2. /\ bpi \in kept /\ sdpc = "P2821" /\ spi = pos[bpi]
      /\ bpi \in 1 .. NFb /\ spi \in 1 .. NFs
  BY <1>1, PairedWriteGuard
<1>3. BA!FieldId = Key(bpi) /\ SA!FieldId = sg[Key(bpi)]
  BY <1>2, KeptAlignment DEF FP, Key, SKey, BA!FieldId, SA!FieldId
<1>4. /\ BA!SourcePair(BA!A!Order[bpi], BA!FieldId)
      /\ SA!SourcePair(SA!A!Order[spi], SA!FieldId)
  BY <1>2 DEF ReadSources
<1>5. sin[SA!A!Order[spi]].c = vr[bin[BA!A!Order[bpi]].c]
  BY <1>2 DEF KeptSources
<1>6. PairedAllocation(Key(bpi), bin[BA!A!Order[bpi]].c)
  BY <1>3, <1>4, <1>5 DEF PairedAllocation, BA!SourcePair, SA!SourcePair
<1>. QED BY <1>6 DEF FieldAllocation

ReadFacts ==
  /\ ReadSources
  /\ BA!InitGuard /\ SA!InitGuard
  /\ BA!RvVI /\ SA!RvVI
  /\ BA!InstalledAllocation /\ SA!InstalledAllocation
  /\ BA!Unique /\ SA!Unique

LEMMA ProjectedReadFacts ==
  ASSUME BA!CP, SA!CP
  PROVE BA!Spec /\ SA!Spec => []ReadFacts
<1>1. BA!Spec => []BA!StoredReadFacts
  BY BA!StoredReadFactsSpec, LinkConst DEF BA!Cardinality, Cardinality
<1>2. SA!Spec => []SA!StoredReadFacts
  BY SA!StoredReadFactsSpec, LinkConst DEF SA!Cardinality, Cardinality
<1>. QED BY <1>1, <1>2, PTL DEF ReadFacts, ReadSources,
                               BA!StoredReadFacts, SA!StoredReadFacts

LEMMA JointAllocatedRead ==
  ASSUME RowP, Widths, PInv, KeptSources, ReadFacts, Joint, bdpc = "P2821"
  PROVE ReadEquality
<1>1. FieldAllocation(bpi) BY PairedAuthoredAllocation DEF Widths, ReadFacts
<1>. QED BY <1>1, PairedFixedRead DEF Widths, ReadFacts

\* The two run projections are premises on this same behavior. RowP,
\* exact LP, and the kept-input description relation are not derived here.
THEOREM AllocatedParsePhaseSpec ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        => /\ [][PairedRead]_pv
           /\ [][PhaseBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. BA!Spec /\ SA!Spec => []ReadFacts BY ProjectedReadFacts
<1>3. PInv /\ KeptSources /\ ReadFacts => PairedRead
  BY JointAllocatedRead DEF PairedRead, ReadEquality, KeyRead
<1>4. ReadFacts => B!RvVI /\ Sm!RvVI
  BY DEF ReadFacts,
         BA!RvVI, BA!RvDom, BA!RvSym, BA!RvHv, BA!RvOwn, BA!RvRow, BA!RvFill, BA!RvPs, BA!RvField,
         BA!SymH, BA!Root, BA!D!Root, BA!D!Ids, BA!D!SymV, BA!D!R!Sym, BA!D!R!Obj,
         B!RvVI, B!RvDom, B!RvSym, B!RvHv, B!RvOwn, B!RvRow, B!RvFill, B!RvPs, B!RvField, B!SymH,
         B!Root, B!D!Root, B!D!Ids, B!D!SymV, B!D!R!Sym, B!D!R!Obj,
         SA!RvVI, SA!RvDom, SA!RvSym, SA!RvHv, SA!RvOwn, SA!RvRow, SA!RvFill, SA!RvPs, SA!RvField,
         SA!SymH, SA!Root, SA!D!Root, SA!D!Ids, SA!D!SymV, SA!D!R!Sym, SA!D!R!Obj,
         Sm!RvVI, Sm!RvDom, Sm!RvSym, Sm!RvHv, Sm!RvOwn, Sm!RvRow, Sm!RvFill, Sm!RvPs, Sm!RvField,
         Sm!SymH, Sm!Root, Sm!D!Root, Sm!D!Ids, Sm!D!SymV, Sm!D!R!Sym, Sm!D!R!Obj
<1>. QED BY <1>1, <1>2, <1>3, <1>4, ParsePhaseSpec, PTL
====
