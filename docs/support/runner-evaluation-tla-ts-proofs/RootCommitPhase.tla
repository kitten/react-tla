---- MODULE RootCommitPhase ----
EXTENDS RootParsePhase, RootCommittedPair

BgCarry == BgFirst /\ B!Committed
SmCarry == SmFirst /\ Sm!Committed

\* Only the flag of the side that has already finished is framed.
LEMMA BgFlagStep ==
  ASSUME LP, PInv, B!Committed, [PNext]_pv
  PROVE B!Committed'
<1>1. B!RA /\ B!RI /\ B!RP /\ B!IDP BY DEF LP, PInv
<1>. QED BY <1>1, BgClient, BgNonClient

LEMMA SmFlagStep ==
  ASSUME LP, PInv, Sm!Committed, [PNext]_pv
  PROVE Sm!Committed'
<1>1. Sm!RA /\ Sm!RI /\ Sm!RP /\ Sm!IDP BY DEF LP, PInv
<1>. QED BY <1>1, SmClient, SmNonClient

LEMMA BgCarryEntry ==
  ASSUME PInv, Ready, BAlone, PhaseBridge
  PROVE BgCarry'
<1>1. B!RA /\ B!RI /\ bdpc = "P1237" BY DEF PInv, Ready
<1>2. B!Committed' BY <1>1, BgCommit
<1>3. bdpc' # "P1237" BY <1>2 DEF B!Committed
<1>4. sdpc' = "P1237"
  BY sValueFrame DEF Ready, BAlone
<1>. QED BY <1>2, <1>3, <1>4 DEF PhaseBridge, Ready, BgFirst, SmFirst, BgCarry

LEMMA SmCarryEntry ==
  ASSUME PInv, Ready, SAlone, PhaseBridge
  PROVE SmCarry'
<1>1. Sm!RA /\ Sm!RI /\ sdpc = "P1237" BY DEF PInv, Ready
<1>2. Sm!Committed' BY <1>1, SmCommit
<1>3. sdpc' # "P1237" BY <1>2 DEF Sm!Committed
<1>4. bdpc' = "P1237"
  BY bValueFrame DEF Ready, SAlone
<1>. QED BY <1>2, <1>3, <1>4 DEF PhaseBridge, Ready, BgFirst, SmFirst, SmCarry

\* Action induction for the interval from the first P1237 through the
\* pre-state of the second. No obligation to leave the interval.
CarryBridge ==
  /\ Ready /\ BAlone => BgCarry'
  /\ Ready /\ SAlone => SmCarry'
  /\ BgCarry /\ ~SAlone => BgCarry'
  /\ SmCarry /\ ~BAlone => SmCarry'

THEOREM CarryStep ==
  ASSUME LP, PInv, [PNext]_pv, [PhaseBridge]_pv
  PROVE [CarryBridge]_pv
<1>1. CASE UNCHANGED pv BY <1>1 DEF CarryBridge
<1>2. CASE ~UNCHANGED pv
  <2>1. PhaseBridge BY <1>2
  <2>2. Ready /\ BAlone => BgCarry' BY <2>1, BgCarryEntry
  <2>3. Ready /\ SAlone => SmCarry' BY <2>1, SmCarryEntry
  <2>4. BgCarry /\ ~SAlone => BgCarry'
    BY <2>1, BgFlagStep DEF CarryBridge, BgCarry, PhaseBridge
  <2>5. SmCarry /\ ~BAlone => SmCarry'
    BY <2>1, SmFlagStep DEF CarryBridge, SmCarry, PhaseBridge
  <2>. QED BY <2>2, <2>3, <2>4, <2>5 DEF CarryBridge
<1>. QED BY <1>1, <1>2

THEOREM CarrySpec ==
  ASSUME RowP
  PROVE PSpec /\ []LP /\ [][PhaseBridge]_pv => [][CarryBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. LP /\ PInv /\ [PNext]_pv /\ [PhaseBridge]_pv => [CarryBridge]_pv
  BY CarryStep
<1>. QED BY <1>1, <1>2, PTL DEF PSpec

\* Independent exit edge. The already-checked phase supplies VA only
\* here, and the second side supplies its own P1237 flag.
THEOREM CarryExit ==
  ASSUME LP, PInv, [PNext]_pv, PhaseBridge,
         (BgCarry /\ SAlone) \/ (SmCarry /\ BAlone)
  PROVE CommittedPair' /\ VA'
<1>1. CASE BgCarry /\ SAlone
  <2>1. B!Committed' BY <1>1, BgFlagStep DEF BgCarry
  <2>2. Sm!RA /\ Sm!RI /\ sdpc = "P1237" BY <1>1 DEF PInv, BgCarry, BgFirst
  <2>3. Sm!Committed' BY <1>1, <2>2, SmCommit
  <2>4. VA' BY <1>1 DEF BgCarry, PhaseBridge
  <2>. QED BY <2>1, <2>3, <2>4 DEF CommittedPair
<1>2. CASE SmCarry /\ BAlone
  <2>1. Sm!Committed' BY <1>2, SmFlagStep DEF SmCarry
  <2>2. B!RA /\ B!RI /\ bdpc = "P1237" BY <1>2 DEF PInv, SmCarry, SmFirst
  <2>3. B!Committed' BY <1>2, <2>2, BgCommit
  <2>4. VA' BY <1>2 DEF SmCarry, PhaseBridge
  <2>. QED BY <2>1, <2>3, <2>4 DEF CommittedPair
<1>. QED BY <1>1, <1>2

ExitBridge ==
  ((BgCarry /\ SAlone) \/ (SmCarry /\ BAlone)) => CommittedPair' /\ VA'

LEMMA ExitStep ==
  ASSUME LP, PInv, [PNext]_pv, [PhaseBridge]_pv
  PROVE [ExitBridge]_pv
<1>1. CASE UNCHANGED pv BY <1>1 DEF ExitBridge
<1>2. CASE ~UNCHANGED pv
  <2>1. PhaseBridge BY <1>2
  <2>. QED BY <2>1, CarryExit DEF ExitBridge
<1>. QED BY <1>1, <1>2

\* No Q60 reduction: the frame uses the original product steps on
\* arbitrarily long admitted intervals. This stops at the second end.
THEOREM CommitPhaseSpec ==
  ASSUME RowP, Widths
  PROVE PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [][PairedRead]_pv
        => [][CarryBridge]_pv /\ [][ExitBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [][PairedRead]_pv
      => [][PhaseBridge]_pv
  BY ParsePhaseSpec
<1>3. LP /\ PInv /\ [PNext]_pv /\ [PhaseBridge]_pv => [ExitBridge]_pv
  BY ExitStep
<1>. QED BY <1>1, <1>2, <1>3, CarrySpec, PTL DEF PSpec

====
