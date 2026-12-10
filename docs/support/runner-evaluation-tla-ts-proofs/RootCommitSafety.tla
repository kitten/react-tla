---- MODULE RootCommitSafety ----
EXTENDS RootCommitPhase, RootAllocatedWake

CommitValue == CommittedPair /\ VA

\* The two cases are the actual unilateral second P1237 actions
\* reached with the first finisher's flag. Exclude product stuttering.
SecondCommit == ~UNCHANGED pv /\ ((BgCarry /\ SAlone) \/ (SmCarry /\ BAlone))

CommitSafety ==
  /\ [][CarryBridge]_pv
  /\ [][SecondCommit => CommitValue']_pv
  /\ [](CommitValue => []CommitValue)

LEMMA CommitSafetyBridges ==
  [][CarryBridge]_pv /\ [][ExitBridge]_pv /\ [][PostCommitBridge]_pv
  => CommitSafety
<1>1. [ExitBridge]_pv => [SecondCommit => CommitValue']_pv
  BY DEF SecondCommit, ExitBridge, CommitValue
<1>2. [PostCommitBridge]_pv /\ CommitValue => CommitValue'
  <2>1. CASE UNCHANGED pv
    <3>1. UNCHANGED <<bdpc, sdpc, bobj, sobj, bcs, scs>>
      BY <2>1 DEF pv, B!vars, B!clientV, B!dstate, Sm!vars, Sm!clientV, Sm!dstate
    <3>. QED BY <3>1 DEF CommitValue, CommittedPair, B!Committed, Sm!Committed, VA, Ren
  <2>2. CASE ~UNCHANGED pv
    BY <2>2 DEF PostCommitBridge, CommitValue
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>1, <1>2, PTL DEF CommitSafety

\* The edge seeds CommitValue in its target; the suffix assertion
\* applies from that target, even if there are no further returns.
\* No progress, existence of an edge, or Q60 reduction is needed.
THEOREM CommitSafetyVRSpec ==
  ASSUME RowP, Widths
  PROVE PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ [][PairedRead]_pv /\ [][WakeVRFacts]_pv
        => CommitSafety
<1>1. PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [][PairedRead]_pv
      => [][CarryBridge]_pv /\ [][ExitBridge]_pv
  BY CommitPhaseSpec
<1>2. PSpec /\ []LP /\ [](V!B!RvVI /\ V!Sm!RvVI) /\ [][WakeVRFacts]_pv
      => [][PostCommitBridge]_pv
  BY PostCommitIntervalVR DEF Widths
<1>. QED BY <1>1, <1>2, CommitSafetyBridges

THEOREM CommitSafetySpec ==
  ASSUME RowP, Widths
  PROVE PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ [][PairedRead]_pv /\ [][WakeFacts]_pv
        => CommitSafety
<1>1. [WakeFacts]_pv => [WakeVRFacts]_pv BY SnapshotWakeVR
<1>. QED BY <1>1, CommitSafetyVRSpec, PTL

\* Allocation supplies the paired read only under the audited projection
\* and kept-source premises. It supplies no additional wake alignment.
THEOREM AllocatedCommitSafety ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ [][WakeFacts]_pv
        => CommitSafety
<1>1. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources => [][PairedRead]_pv
  BY AllocatedParsePhaseSpec
<1>. QED BY <1>1, CommitSafetySpec

\* The paired allocation is required only on actual kept done edges.
\* No relation between the two historical import heads is assumed.
THEOREM RetainedWakeCommitSafety ==
  ASSUME RowP, Widths, BA!CP, SA!CP
  PROVE PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources
        /\ [](B!RvVI /\ Sm!RvVI) /\ [](V!B!RvVI /\ V!Sm!RvVI)
        /\ []KeptDescriptionsFix /\ [][KeptWakeAlloc]_pv
        => CommitSafety
<1>1. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptSources => [][PairedRead]_pv
  BY AllocatedParsePhaseSpec
<1>2. PSpec /\ []LP /\ BA!Spec /\ SA!Spec /\ []KeptDescriptionsFix /\ [][KeptWakeAlloc]_pv
      => [][WakeVRFacts]_pv
  BY AllocatedWakeVRSpec
<1>. QED BY <1>1, <1>2, CommitSafetyVRSpec
====
