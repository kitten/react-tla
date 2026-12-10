---- MODULE RootParsePhase ----
EXTENDS RootParseValue

ParseStart == Joint /\ bdpc = "P1344" /\ sdpc = "P1344"
PairedRead == (Joint /\ bdpc = "P2821") => KeyRead

\* The active phase starts at a joint parse entry. The first finisher
\* can take its other admitted product steps while the peer is at P1237.
\* On the second P1237 edge the contract ends with VA, not []VA.
PhaseBridge ==
  /\ ParseStart => InParse'
  /\ InParse => InParse' \/ Ready'
  /\ Ready => Ready' \/ BgFirst' \/ SmFirst'
  /\ BgFirst => IF SAlone THEN VA' ELSE BgFirst'
  /\ SmFirst => IF BAlone THEN VA' ELSE SmFirst'

THEOREM ParsePhaseStep ==
  ASSUME RowP, Widths, LP, PInv, B!RvVI, Sm!RvVI, [PNext]_pv, PairedRead
  PROVE PhaseBridge
<1>1. SlotsInRange BY WidthsGiveSlots DEF Widths
<1>2. ParseStart => InParse' BY ParseEntry DEF ParseStart
<1>3. InParse => InParse' \/ Ready' BY ParseStep DEF PairedRead
<1>4. Ready => Ready' \/ BgFirst' \/ SmFirst' BY <1>1, FirstEnd
<1>5. BgFirst => IF SAlone THEN VA' ELSE BgFirst' BY <1>1, BgFirstStep
<1>6. SmFirst => IF BAlone THEN VA' ELSE SmFirst' BY <1>1, SmFirstStep
<1>. QED BY <1>2, <1>3, <1>4, <1>5, <1>6 DEF PhaseBridge

PhaseActive == InParse \/ Ready \/ BgFirst \/ SmFirst
SecondParseEnd == (BgFirst /\ SAlone) \/ (SmFirst /\ BAlone)

\* Induction interface for a slice starting at ParseStart. No premise
\* requires a first or second end to occur.
THEOREM ParsePhaseInduction ==
  ASSUME PhaseBridge
  PROVE /\ ParseStart => PhaseActive'
        /\ PhaseActive /\ ~SecondParseEnd => PhaseActive'
        /\ SecondParseEnd => VA'
BY DEF PhaseBridge, PhaseActive, SecondParseEnd

\* Action safety on the actual conditional product. LP, the two local
\* value invariants, and the paired key read remain run premises.
\* Bracketing admits product stutter without adding a phase variable.
THEOREM ParsePhaseSpec ==
  ASSUME RowP, Widths
  PROVE PSpec /\ []LP /\ [](B!RvVI /\ Sm!RvVI) /\ [][PairedRead]_pv
        => [][PhaseBridge]_pv
<1>1. PSpec /\ []LP => []PInv BY PSpecInv
<1>2. LP /\ PInv /\ B!RvVI /\ Sm!RvVI /\ [PNext]_pv /\ [PairedRead]_pv
      => [PhaseBridge]_pv
  BY ParsePhaseStep
<1>. QED BY <1>1, <1>2, PTL DEF PSpec

====
