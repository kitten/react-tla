---- MODULE RootAllocatedWake ----
EXTENDS RootReturnAction, RootAllocatedRead

KeptDescriptionsFix ==
  \A j \in kept : vr[bin[BA!A!Order[j]].c] = bin[BA!A!Order[j]].c

\* This is the exact paired history still required at a kept return.
\* Neither JOK nor the run projections supply the matching allocation.
KeptWakeAlloc ==
  KeptDone => \E j \in kept : PairedAllocation(bdrid, bin[BA!A!Order[j]].c)

LEMMA WakeChunkPairs ==
  ASSUME PInv, KeptDone, BA!InstalledAllocation, SA!InstalledAllocation
  PROVE BA!HasPair(bdrid, bprow[1][2][2]) /\ SA!HasPair(sdrid, sprow[1][2][2])
<1>1. bdpc = "wake" /\ sdpc = "wake"
  BY DEF KeptDone, BgDoneWake, SmDoneWake
<1>2. bdrid \in BA!SymH /\ sdrid \in SA!SymH
  BY <1>1 DEF PInv, B!RA, Sm!RA, B!WakeInv, Sm!WakeInv, BA!SymH, SA!SymH,
               B!D!Ids, Sm!D!Ids, BA!D!Ids, SA!D!Ids, B!Root, Sm!Root,
               BA!Root, SA!Root, B!D!Root, Sm!D!Root, BA!D!Root, SA!D!Root
<1>. QED BY <1>1, <1>2 DEF BA!InstalledAllocation, SA!InstalledAllocation,
                          BA!AllocatedKey, SA!AllocatedKey, BA!HasPair, SA!HasPair

THEOREM AllocatedWakeTexts ==
  ASSUME PInv, KeptDone, KeptWakeAlloc, KeptDescriptionsFix,
         BA!InstalledAllocation, SA!InstalledAllocation, BA!Unique, SA!Unique
  PROVE sprow[1][2][2] = bprow[1][2][2] /\ V!VR
<1>1. PICK j \in kept : PairedAllocation(bdrid, bin[BA!A!Order[j]].c)
  BY DEF KeptWakeAlloc
<1>2. BA!HasPair(bdrid, bin[BA!A!Order[j]].c) /\ SA!HasPair(sdrid, vr[bin[BA!A!Order[j]].c])
  BY <1>1 DEF KeptDone, PairedAllocation
<1>3. BA!HasPair(bdrid, bprow[1][2][2]) /\ SA!HasPair(sdrid, sprow[1][2][2])
  BY WakeChunkPairs
<1>4. bprow[1][2][2] = bin[BA!A!Order[j]].c /\ sprow[1][2][2] = vr[bin[BA!A!Order[j]].c]
  BY <1>2, <1>3 DEF BA!HasPair, SA!HasPair, BA!Unique, SA!Unique
<1>. QED BY <1>1, <1>4 DEF KeptDescriptionsFix, V!VR, V!B!RvC, V!Sm!RvC

THEOREM AllocatedWakeVRSpec ==
  ASSUME RowP, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptDescriptionsFix /\ [][KeptWakeAlloc]_pv
        => [][WakeVRFacts]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. BA!Spec /\ SA!Spec => []ReadFacts BY ProjectedReadFacts
<1>3. PInv /\ ReadFacts /\ KeptDescriptionsFix /\ [KeptWakeAlloc]_pv => [WakeVRFacts]_pv
  BY AllocatedWakeTexts DEF ReadFacts, KeptWakeAlloc, WakeVRFacts
<1>. QED BY <1>1, <1>2, <1>3, PTL
====
