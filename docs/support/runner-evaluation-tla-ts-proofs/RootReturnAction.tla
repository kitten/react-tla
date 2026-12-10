---- MODULE RootReturnAction ----
EXTENDS RootCommittedPair, RootWakeStep

\* No finite reduction: keep the exact IDs, slots and actual return actions.
KeptDone == Joint /\ BgDoneWake /\ SmDoneWake /\ bdrid \in KI /\ sdrid = sg[bdrid]
RemovedDone == BAlone /\ BgDoneWake /\ bdrid \notin KI

LEMMA JointSelect ==
  ASSUME Joint, BgDoneWake
  PROVE KeptDone
BY DEF KeptDone, BgDoneWake, SmDoneWake, Joint, JOK, FP

LEMMA AloneSelect ==
  ASSUME BAlone, BgDoneWake
  PROVE RemovedDone
BY DEF RemovedDone, BgDoneWake, BAlone, BOK, FP, B!RSt

THEOREM ReturnSelect ==
  ASSUME BgReturn
  PROVE KeptDone \/ RemovedDone
BY JointSelect, AloneSelect DEF BgReturn

\* Translate only the fieldwise value relation. The product actions above
\* and the wake-step lemmas already share the RootListProj instance.
LEMMA ValueVocabulary ==
  VA = V!VA
BY DEF VA, V!VA, F, V!F, Ren, V!Ren

LEMMA NextValueVocabulary ==
  VA' = V!VA'
BY DEF VA, V!VA, F, V!F, Ren, V!Ren

THEOREM KeptReturnValueVR ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, KeptDone,
         V!VR,
         V!B!RvVI, V!Sm!RvVI, VA
  PROVE VA'
<1>1. Joint /\ bdpc = "wake" BY DEF KeptDone, BgDoneWake
<1>2. V!VA BY ValueVocabulary
<1>3. V!VA' BY <1>1, <1>2, JointWakeValueVR
<1>. QED BY <1>3, NextValueVocabulary

THEOREM KeptReturnValue ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, KeptDone,
         MatchedWakeKeys(KK, bprow, sprow, bchead, schead),
         \A c \in KK : vr[c] = c,
         V!B!RvVI, V!Sm!RvVI, VA
  PROVE VA'
<1>1. V!VR BY KeptWakeVR
<1>. QED BY <1>1, KeptReturnValueVR

THEOREM RemovedReturnValue ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, RemovedDone,
         V!B!RvVI, VA
  PROVE VA'
<1>1. BAlone /\ bdpc = "wake" /\ brpc = "done" BY DEF RemovedDone, BgDoneWake
<1>2. V!VA BY ValueVocabulary
<1>3. V!VA' BY <1>1, <1>2, RemovedWakeValue
<1>. QED BY <1>3, NextValueVocabulary

WakeFacts ==
  KeptDone => /\ MatchedWakeKeys(KK, bprow, sprow, bchead, schead)
              /\ \A c \in KK : vr[c] = c

\* The snapshot endpoint remains available. Only its consequence VR is
\* consumed by the return step.
WakeVRFacts == KeptDone => V!VR

LEMMA SnapshotWakeVR ==
  ASSUME WakeFacts
  PROVE WakeVRFacts
BY KeptWakeVR DEF WakeFacts, WakeVRFacts

THEOREM PostCommitValueStepVR ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, LP,
         CommittedPair, VA, [PNext]_pv, V!B!RvVI, V!Sm!RvVI, WakeVRFacts
  PROVE CommittedPair' /\ VA'
<1>1. CASE ~BgReturn BY <1>1, NoReturnValue
<1>2. CASE BgReturn
  <2>1. CommittedPair' BY CommittedPairStep
  <2>2. KeptDone \/ RemovedDone BY <1>2, ReturnSelect
  <2>3. KeptDone => VA' BY KeptReturnValueVR DEF WakeVRFacts
  <2>4. RemovedDone => VA' BY RemovedReturnValue
  <2>. QED BY <2>1, <2>2, <2>3, <2>4
<1>. QED BY <1>1, <1>2

\* Carry a supplied second-commit seed through the admitted suffix.
\* The release-value relation is required only on actual kept returns.
PostCommitBridge == CommittedPair /\ VA => CommittedPair' /\ VA'

LEMMA PostCommitBridgeStepVR ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, LP,
         [PNext]_pv, V!B!RvVI, V!Sm!RvVI, [WakeVRFacts]_pv
  PROVE [PostCommitBridge]_pv
<1>1. CASE UNCHANGED pv BY <1>1
<1>2. CASE ~UNCHANGED pv
  <2>1. WakeVRFacts BY <1>2
  <2>. QED BY <2>1, PostCommitValueStepVR DEF PostCommitBridge
<1>. QED BY <1>1, <1>2

THEOREM PostCommitIntervalVR ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs
  PROVE PSpec /\ []LP /\ [](V!B!RvVI /\ V!Sm!RvVI) /\ [][WakeVRFacts]_pv
        => [][PostCommitBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. LP /\ PInv /\ V!B!RvVI /\ V!Sm!RvVI /\ [PNext]_pv /\ [WakeVRFacts]_pv
      => [PostCommitBridge]_pv
  BY PostCommitBridgeStepVR
<1>. QED BY <1>1, <1>2, PTL DEF PSpec

THEOREM PostCommitValueStep ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, LP,
         CommittedPair, VA, [PNext]_pv, V!B!RvVI, V!Sm!RvVI, WakeFacts
  PROVE CommittedPair' /\ VA'
<1>1. WakeVRFacts BY SnapshotWakeVR
<1>. QED BY <1>1, PostCommitValueStepVR

LEMMA PostCommitBridgeStep ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs, PInv, LP,
         [PNext]_pv, V!B!RvVI, V!Sm!RvVI, [WakeFacts]_pv
  PROVE [PostCommitBridge]_pv
<1>1. CASE UNCHANGED pv BY <1>1
<1>2. CASE ~UNCHANGED pv
  <2>1. WakeFacts BY <1>2
  <2>2. WakeVRFacts BY <2>1, SnapshotWakeVR
  <2>. QED BY <2>2, PostCommitValueStepVR DEF PostCommitBridge
<1>. QED BY <1>1, <1>2

THEOREM PostCommitInterval ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs
  PROVE PSpec /\ []LP /\ [](V!B!RvVI /\ V!Sm!RvVI) /\ [][WakeFacts]_pv
        => [][PostCommitBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. LP /\ PInv /\ V!B!RvVI /\ V!Sm!RvVI /\ [PNext]_pv /\ [WakeFacts]_pv
      => [PostCommitBridge]_pv
  BY PostCommitBridgeStep
<1>. QED BY <1>1, <1>2, PTL DEF PSpec
====
