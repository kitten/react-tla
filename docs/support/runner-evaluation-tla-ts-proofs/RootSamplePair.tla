---- MODULE RootSamplePair ----
EXTENDS RootSampleHistory

CONSTANTS SmallNF, kept, pos, vr

ID == INSTANCE RootInputDeletion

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

SH == INSTANCE RootSampleHistory WITH Pool <- Pool, NF <- SmallNF,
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

\* Same kept source map as RootAllocatedRead, expressed on the two
\* one-run history carriers. It relates source keys, not allocated IDs.
SlotsInRange == kept \subseteq 1 .. NF /\ pos \in [kept -> 1 .. SmallNF]
KeptSources == \A j \in kept : SH!AuthoredKey(pos[j]) = vr[AuthoredKey(j)]
ReleasedSample == Sample /\ SH!Sample

RenDec(x) == IF x.k = "sym" THEN [x EXCEPT !.c = vr[x.c]] ELSE x
KeptSampleAt(j) ==
  SH!DecS(SH!FieldSlot(pos[j])) = RenDec(DecS(FieldSlot(j)))
KeptObservation == SlotsInRange /\ \A j \in kept : KeptSampleAt(j)

\* The actual per-slot DecS values, with no VA or wake snapshot premise.
LEMMA AuthoredPairAt ==
  ASSUME NEW CONSTANT j \in kept, KeptSources,
         AuthoredSampleValue(j), SH!AuthoredSampleValue(pos[j])
  PROVE KeptSampleAt(j)
<1>1. SH!AuthoredKey(pos[j]) = vr[AuthoredKey(j)] BY DEF KeptSources
<1>. QED BY <1>1 DEF KeptSampleAt, RenDec, AuthoredSampleValue, SH!AuthoredSampleValue,
                     A!Dec, SH!A!Dec, A!NoA, SH!A!NoA

THEOREM AuthoredPair ==
  ASSUME SlotsInRange, KeptSources,
         \A j \in kept : AuthoredSampleValue(j) /\ SH!AuthoredSampleValue(pos[j])
  PROVE KeptObservation
BY AuthoredPairAt DEF KeptObservation

\* Neither initial state is a released sample: each root status starts
\* at "none". The generic comparison tests the kept source map at the
\* sample. The exact-deletion specialization below derives that map.
BgHistoryAt(j) == ActiveHistory(j) \/ CommittedHistory(j)
SmHistoryAt(j) == SH!ActiveHistory(pos[j]) \/ SH!CommittedHistory(pos[j])

\* P1344 seeds each run's active phase. Its P1237 edge seeds the
\* committed phase, and only the committed suffix can give a released
\* idle sample. The history guard permits different phases on the two
\* carriers, so they need not enter or commit on the same edge.
PairSampleSafety(j) ==
  [](BgHistoryAt(j) /\ SmHistoryAt(j) =>
      [](ReleasedSample /\ KeptSources => KeptSampleAt(j)))

LEMMA LiftAuthoredPairAt ==
  ASSUME CP, SH!CP, SlotsInRange, NEW CONSTANT j \in kept
  PROVE SampleHistorySafety(j) /\ SH!SampleHistorySafety(pos[j])
        => PairSampleSafety(j)
<1>1. ReleasedSample /\ KeptSources
      /\ (Sample => AuthoredSampleValue(j))
      /\ (SH!Sample => SH!AuthoredSampleValue(pos[j]))
      => KeptSampleAt(j)
  BY AuthoredPairAt DEF ReleasedSample
<1>. QED BY <1>1, PTL DEF PairSampleSafety, BgHistoryAt, SmHistoryAt, ReleasedSample,
                            SampleHistorySafety, SH!SampleHistorySafety

\* The history facts are derived from each one-run Spec and CP.
\* This is an implication on two carriers, not a product run, an
\* alignment of transitions, or an assertion that any sample occurs.
THEOREM TwoLiveSampleSafetyAt ==
  ASSUME CP, SH!CP, SlotsInRange, NEW CONSTANT j \in kept
  PROVE Spec /\ SH!Spec => PairSampleSafety(j)
<1>1. j \in 1 .. NF /\ pos[j] \in 1 .. SmallNF BY DEF SlotsInRange
<1>2. Spec => SampleHistorySafety(j) BY <1>1, LiveSampleHistory
<1>3. SmallNF \in Nat \ {0} /\ SH!Cardinality(Pool) <= 3 BY DEF SH!CP
<1>4. SH!Spec => SH!SampleHistorySafety(pos[j]) BY <1>1, <1>3, SH!LiveSampleHistory
<1>5. SampleHistorySafety(j) /\ SH!SampleHistorySafety(pos[j]) => PairSampleSafety(j)
  BY LiftAuthoredPairAt
<1>. QED BY <1>2, <1>4, <1>5, PTL

\* The caller supplies an exact ordered deletion of the chosen inputs.
ExactDeletion(bigInput,smallInput,sel) ==
  /\ ID!Input(NF,Pool,bigInput)
  /\ ID!Ordered(NF,sel)
  /\ DOMAIN sel = ID!Idx(SmallNF)
  /\ smallInput = ID!Small(bigInput,sel)
  /\ kept = ID!Keep(sel)
  /\ pos = ID!Pos(sel)
  /\ vr = [k \in Pool |-> k]

LEMMA DeletionSlots ==
  ASSUME NEW CONSTANT bigInput, NEW CONSTANT smallInput, NEW CONSTANT sel,
         ExactDeletion(bigInput,smallInput,sel)
  PROVE SlotsInRange
BY ID!PositionMap DEF ExactDeletion, SlotsInRange, ID!Idx

LEMMA DeletionSources ==
  ASSUME CP, SH!CP,
         NEW CONSTANT bigInput, NEW CONSTANT smallInput, NEW CONSTANT sel,
         ExactDeletion(bigInput,smallInput,sel),
         in = bigInput, sin = smallInput
  PROVE KeptSources
<1>1. SlotsInRange BY DeletionSlots
<1>2. SmallNF \in Nat \ {0} /\ SH!Cardinality(Pool) <= 3 BY DEF SH!CP
<1>3. ASSUME NEW CONSTANT j \in kept
      PROVE SH!AuthoredKey(pos[j]) = vr[AuthoredKey(j)]
  <2>1. j \in 1 .. NF /\ pos[j] \in 1 .. SmallNF BY <1>1 DEF SlotsInRange
  <2>2. FieldSlot(j) = ID!Slot(j)
    BY <2>1, FieldSlotShape DEF RvSlot, ID!Slot
  <2>3. SH!FieldSlot(pos[j]) = ID!Slot(pos[j])
    BY <2>1, <1>2, SH!FieldSlotShape DEF SH!RvSlot, ID!Slot
  <2>4. ID!Desc(smallInput,pos[j]) = vr[ID!Desc(bigInput,j)]
    BY ID!ExactDescription DEF ExactDeletion
  <2>. QED BY <2>2, <2>3, <2>4 DEF AuthoredKey, SH!AuthoredKey, ID!Desc
<1>. QED BY <1>3 DEF KeptSources

ChosenInputs(bigInput,smallInput) == in = bigInput /\ sin = smallInput

\* Each supplied Spec preserves its own initial input. The comparison
\* is guarded and asserts no sample existence or alignment of schedules.
THEOREM TwoFixedInputSampleSafetyAt ==
  ASSUME CP, SH!CP,
         NEW CONSTANT bigInput, NEW CONSTANT smallInput, NEW CONSTANT sel,
         ExactDeletion(bigInput,smallInput,sel), NEW CONSTANT j \in kept
  PROVE Spec /\ SH!Spec /\ ChosenInputs(bigInput,smallInput) =>
        [](BgHistoryAt(j) /\ SmHistoryAt(j) =>
            [](ReleasedSample => KeptSampleAt(j)))
<1>1. SlotsInRange BY DeletionSlots
<1>2. ChosenInputs(bigInput,smallInput) => KeptSources
  BY DeletionSources DEF ChosenInputs
<1>3. Spec /\ SH!Spec => PairSampleSafety(j)
  BY <1>1, TwoLiveSampleSafetyAt
<1>4. SmallNF \in Nat \ {0} /\ SH!Cardinality(Pool) <= 3 BY DEF SH!CP
<1>5. SH!Spec => []UNCHANGED sin BY <1>4, SH!LiveInputFrame, PTL
<1>6. ChosenInputs(bigInput,smallInput) /\ UNCHANGED in /\ UNCHANGED sin =>
      ChosenInputs(bigInput,smallInput)'
  BY DEF ChosenInputs
<1>. QED BY <1>2, <1>3, LiveInputFrame, <1>5, <1>6, PTL DEF PairSampleSafety

====
