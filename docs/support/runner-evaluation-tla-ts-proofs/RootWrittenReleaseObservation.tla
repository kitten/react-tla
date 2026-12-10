---- MODULE RootWrittenReleaseObservation ----
EXTENDS RootWrittenCommitSafety, RootReleaseObservation

\* In the suffix from the changing parse seed, the second P1237 seeds
\* CommitValue at its target. From that target onward, compare only an
\* actual released sample. Neither the second commit nor the sample is
\* required to occur.
SampledReleaseSafety ==
  /\ [][SecondCommit => CommitValue']_pv
  /\ [](CommitValue => [](ReleasedSample => KeptObservation))

LEMMA CommitSafetyObservation ==
  ASSUME SlotsInRange
  PROVE CommitSafety => SampledReleaseSafety
<1>1. CommitValue /\ ReleasedSample => KeptObservation
  BY ReleaseObservation DEF CommitValue
<1>. QED BY <1>1, PTL DEF CommitSafety, SampledReleaseSafety

THEOREM WrittenSeedReleaseObservation ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ []KeptDescriptionsFix
        => []([~WrittenSeed]_pv \/ SampledReleaseSafety)
<1>1. SlotsInRange BY WidthsGiveSlots DEF Widths
<1>2. CommitSafety => SampledReleaseSafety BY <1>1, CommitSafetyObservation
<1>3. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ []KeptDescriptionsFix
        => []([~WrittenSeed]_pv \/ CommitSafety)
  BY WrittenSeedCommitSafety
<1>. QED BY <1>2, <1>3, PTL
====
