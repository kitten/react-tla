---- MODULE RootWrittenCommitSafety ----
EXTENDS RootWrittenWakeSuffix, RootCommitSafety

\* Unlike PSpec, these inherited facts do not require PInit at the cut.
PostCommitFacts ==
  /\ PInv /\ LP /\ ReadFacts /\ KeptDescriptionsFix
  /\ V!B!RvVI /\ V!Sm!RvVI

LEMMA PostCommitFactsSpec ==
  ASSUME RowP, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptDescriptionsFix
        /\ [](V!B!RvVI /\ V!Sm!RvVI)
        => []PostCommitFacts /\ [][PNext]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. BA!Spec /\ SA!Spec => []ReadFacts BY ProjectedReadFacts
<1>. QED BY <1>1, <1>2, PTL DEF PSpec, PostCommitFacts

LEMMA AllocatedPostCommitStep ==
  ASSUME RowP, Widths, PostCommitFacts, [PNext]_pv, [KeptWakeAlloc]_pv
  PROVE [PostCommitBridge]_pv
<1>1. [WakeVRFacts]_pv
  <2>1. CASE UNCHANGED pv BY <2>1
  <2>2. CASE ~UNCHANGED pv
    <3>1. KeptWakeAlloc BY <2>2
    <3>. QED BY <3>1, AllocatedWakeTexts DEF PostCommitFacts, ReadFacts, KeptWakeAlloc, WakeVRFacts
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, PostCommitBridgeStepVR DEF PostCommitFacts, Widths

LEMMA AllocatedPostCommitSuffix ==
  ASSUME RowP, Widths
  PROVE []PostCommitFacts /\ [][PNext]_pv /\ [][KeptWakeAlloc]_pv
        => [][PostCommitBridge]_pv
<1>1. PostCommitFacts /\ [PNext]_pv /\ [KeptWakeAlloc]_pv => [PostCommitBridge]_pv
  BY AllocatedPostCommitStep
<1>. QED BY <1>1, PTL

\* Evaluate the suffix at the source of the changing joint P1344 edge.
\* This includes that edge and every later edge, not the preceding
\* prefix. The second commit seeds CommitValue at its own target.
THEOREM WrittenSeedCommitSafety ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ []KeptDescriptionsFix
        => []([~WrittenSeed]_pv \/ CommitSafety)
<1>1. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources => [][PairedRead]_pv
  BY AllocatedParsePhaseSpec
<1>2. PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [][PairedRead]_pv
      => [][CarryBridge]_pv /\ [][ExitBridge]_pv
  BY CommitPhaseSpec
<1>3. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptDescriptionsFix
      /\ [](V!B!RvVI /\ V!Sm!RvVI)
      => []PostCommitFacts /\ [][PNext]_pv
  BY PostCommitFactsSpec
<1>4. BA!Spec /\ SA!Spec => []([~WrittenSeed]_pv \/ [][KeptWakeAlloc]_pv)
  BY WrittenSeedWakeSuffix
<1>5. []PostCommitFacts /\ [][PNext]_pv /\ [][CarryBridge]_pv /\ [][ExitBridge]_pv
      /\ []([~WrittenSeed]_pv \/ [][KeptWakeAlloc]_pv)
      => []([~WrittenSeed]_pv \/ CommitSafety)
  BY AllocatedPostCommitSuffix, CommitSafetyBridges, PTL
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, PTL

====
