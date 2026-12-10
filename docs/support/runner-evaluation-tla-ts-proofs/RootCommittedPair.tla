---- MODULE RootCommittedPair ----
EXTENDS RootAsyncValue

\* Symbolic framing over the original product and ID domain.
\* No finite reduction is used.
BgDoneWake == bdpc = "wake" /\ brpc = "done"
SmDoneWake == sdpc = "wake" /\ srpc = "done"

BgReturn == (BAlone \/ Joint) /\ BgDoneWake
SmReturn == (SAlone \/ Joint) /\ SmDoneWake

CommittedPair == B!Committed /\ Sm!Committed

LEMMA BgNonClient ==
  ASSUME B!Committed, [PNext]_pv, ~(BAlone \/ Joint)
  PROVE B!Committed' /\ UNCHANGED bobj
<1>1. B!Producer \/ B!BeginRow \/ B!BeginRead \/ B!EndClient \/ UNCHANGED B!vars
  BY DEF PNext, pv, BProd, SProd, BEdge, SEdge, SAlone
<1>. QED BY <1>1, Inst, B!CommittedNonClient

LEMMA BgClient ==
  ASSUME B!RA, B!RI, B!RP, B!IDP, B!Committed, BAlone \/ Joint
  PROVE B!Committed' /\ (~BgDoneWake => UNCHANGED bobj)
<1>1. B!ClientStep BY DEF BAlone, Joint
<1>. QED BY <1>1, Inst, B!CommittedClient DEF BgDoneWake

THEOREM BgCommit ==
  ASSUME B!RA, B!RI, BAlone \/ Joint, bdpc = "P1237"
  PROVE B!Committed'
<1>1. B!ClientStep BY DEF BAlone, Joint
<1>. QED BY <1>1, Inst, B!CommitSeeds

LEMMA SmNonClient ==
  ASSUME Sm!Committed, [PNext]_pv, ~(SAlone \/ Joint)
  PROVE Sm!Committed' /\ UNCHANGED sobj
<1>1. Sm!Producer \/ Sm!BeginRow \/ Sm!BeginRead \/ Sm!EndClient \/ UNCHANGED Sm!vars
  BY DEF PNext, pv, BProd, SProd, BEdge, SEdge, BAlone
<1>. QED BY <1>1, Inst, Sm!CommittedNonClient

LEMMA SmClient ==
  ASSUME Sm!RA, Sm!RI, Sm!RP, Sm!IDP, Sm!Committed, SAlone \/ Joint
  PROVE Sm!Committed' /\ (~SmDoneWake => UNCHANGED sobj)
<1>1. Sm!ClientStep BY DEF SAlone, Joint
<1>. QED BY <1>1, Inst, Sm!CommittedClient DEF SmDoneWake

THEOREM SmCommit ==
  ASSUME Sm!RA, Sm!RI, SAlone \/ Joint, sdpc = "P1237"
  PROVE Sm!Committed'
<1>1. Sm!ClientStep BY DEF SAlone, Joint
<1>. QED BY <1>1, Inst, Sm!CommitSeeds

\* SOK permits the follower's non-done wakes, but not a unilateral
\* done return. A joint follower return is necessarily a Bg return too.
LEMMA SmallReturnJoint ==
  ASSUME PInv, SmReturn
  PROVE Joint /\ BgDoneWake
<1>1. ~SAlone BY DEF SmReturn, SmDoneWake, SAlone, SOK, Sm!RSt
<1>2. sdpc = "wake" /\ srpc = "done" BY DEF SmReturn, SmDoneWake
<1>3. bdpc \notin FP BY <1>2 DEF PInv, FP
<1>4. Joint BY <1>1 DEF SmReturn
<1>. QED BY <1>2, <1>3, <1>4 DEF BgDoneWake, Joint, JOK

THEOREM CommittedPairStep ==
  ASSUME PInv, LP, CommittedPair, [PNext]_pv
  PROVE CommittedPair'
        /\ (~BgReturn => UNCHANGED bobj)
        /\ (~SmReturn => UNCHANGED sobj)
<1>1. B!RA /\ B!RI /\ B!RP /\ B!IDP /\ B!Committed
  BY DEF PInv, LP, CommittedPair
<1>2. Sm!RA /\ Sm!RI /\ Sm!RP /\ Sm!IDP /\ Sm!Committed
  BY DEF PInv, LP, CommittedPair
<1>3. B!Committed' /\ (~BgReturn => UNCHANGED bobj)
  BY <1>1, BgClient, BgNonClient DEF BgReturn
<1>4. Sm!Committed' /\ (~SmReturn => UNCHANGED sobj)
  BY <1>2, SmClient, SmNonClient DEF SmReturn
<1>. QED BY <1>3, <1>4 DEF CommittedPair

THEOREM NoReturnValue ==
  ASSUME PInv, LP, CommittedPair, [PNext]_pv, VA, ~BgReturn
  PROVE CommittedPair' /\ VA'
<1>1. ~SmReturn BY SmallReturnJoint DEF BgReturn
<1>2. CommittedPair' /\ UNCHANGED <<bobj, sobj>> BY <1>1, CommittedPairStep
<1>. QED BY <1>2 DEF VA

====
