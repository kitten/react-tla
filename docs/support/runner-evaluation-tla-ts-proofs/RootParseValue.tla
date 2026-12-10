---- MODULE RootParseValue ----
EXTENDS RootAsyncValue, RootFieldHandoff

Widths == Len(BR) = NFb /\ Len(SR) = NFs
InParse == bdpc \in FP /\ SmallInit /\ PVA
KeyRead == Sm!D!KeyOf(SKey) = vr[B!D!KeyOf(bprow[bpi][2][2])]
Writes == {"P2357", "P2821"}
Tests == {"P6542", "P2672", "P2695"}

\* Adding exactly one aligned field suffices; the former prefix is framed.
LEMMA ExtendValue ==
  ASSUME PVA, bpi \in kept, bpi' = bpi + 1,
         \A k \in kept : k # bpi => pos[k] # pos[bpi],
         spv'[pos[bpi]] = Ren(bpv'[bpi]),
         \A k \in kept \ {bpi} : bpv'[k] = bpv[k] /\ spv'[pos[k]] = spv[pos[k]],
         kept \subseteq Nat, bpi \in Nat
  PROVE PVA'
BY DEF PVA

LEMMA SkipValue ==
  ASSUME PVA, NEW n \in Nat \ kept, NEW v,
         bpi = n, bpi' = n + 1,
         bpv' = [bpv EXCEPT ![n] = v], UNCHANGED spv,
         kept \subseteq Nat, kept \subseteq DOMAIN bpv
  PROVE PVA'
<1>. SUFFICES ASSUME NEW k \in kept, k < bpi'
     PROVE spv'[pos[k]] = Ren(bpv'[k]) BY DEF PVA
<1>1. k \in Nat /\ k # n OBVIOUS
<1>2. k < bpi BY <1>1
<1>3. k \in DOMAIN bpv OBVIOUS
<1>4. bpv'[k] = bpv[k] BY <1>1, <1>3
<1>. QED BY <1>2, <1>4 DEF PVA

THEOREM ParseEntry ==
  ASSUME RowP, Joint, bdpc = "P1344", sdpc = "P1344"
  PROVE InParse'
<1>1. kept \subseteq Nat /\ \A k \in kept : k >= 1 BY RowFacts DEF RowP
<1>2. bpi' = 1 /\ bdpc' = "P6542" /\ sdpc' = "P6542"
  BY Inst, B!RvP1344, Sm!RvP1344 DEF Joint
<1>. QED BY <1>1, <1>2 DEF InParse, SmallInit, FP, PVA

LEMMA SymbolStep ==
  ASSUME RowP, Widths, PInv, Joint, bdpc = "P2821", KeyRead,
         SmallInit, PVA, B!RvVI, Sm!RvVI
  PROVE PVA'
<1>1. /\ bpi \in kept /\ sdpc = "P2821" /\ spi = pos[bpi]
      /\ bpi \in 1 .. NFb /\ spi \in 1 .. NFs
      /\ bcs[bprow[bpi][2][2]] = "init" /\ scs[SKey] = "init"
  BY PairedWriteGuard DEF Widths
<1>2. B!InitGuard /\ Sm!InitGuard BY <1>1 DEF B!InitGuard, Sm!InitGuard, B!FieldId, Sm!FieldId, SKey
<1>3. B!ClientStep /\ Sm!ClientStep BY DEF Joint
<1>4. /\ bpi' = bpi + 1
      /\ bpv'[bpi] = B!D!SymV(B!D!KeyOf(B!FieldId))
      /\ \A j \in DOMAIN bpv \ {bpi} : bpv'[j] = bpv[j]
  BY <1>1, <1>2, <1>3, Inst, B!KeptFieldWrite
<1>5. /\ spv'[spi] = Sm!D!SymV(Sm!D!KeyOf(Sm!FieldId))
      /\ \A j \in DOMAIN spv \ {spi} : spv'[j] = spv[j]
  BY <1>1, <1>2, <1>3, Inst, Sm!KeptFieldWrite
<1>6. spv'[pos[bpi]] = Ren(bpv'[bpi])
  BY <1>1, <1>4, <1>5 DEF Ren, KeyRead, B!FieldId, Sm!FieldId, SKey, B!D!SymV, Sm!D!SymV
<1>7. /\ kept \subseteq Nat /\ bpi \in Nat
      /\ \A k \in kept : k # bpi => pos[k] # pos[bpi]
      /\ \A k \in kept : k \in DOMAIN bpv /\ pos[k] \in DOMAIN spv
  BY <1>1, RowFacts, WidthsGiveSlots DEF RowP, Widths, SlotsInRange, B!RvVI, Sm!RvVI, B!RvDom, Sm!RvDom
<1>. QED BY <1>1, <1>4, <1>5, <1>6, <1>7, ExtendValue

LEMMA NullStep ==
  ASSUME RowP, Widths, PInv, Joint, bdpc = "P2357", bpi \in kept,
         PVA, B!RvVI, Sm!RvVI
  PROVE PVA'
<1>1. sdpc = "P2357" /\ spi = pos[bpi]
  BY Facts, KeptAlignment DEF FP
<1>2. bpv' = [bpv EXCEPT ![bpi] = B!D!NullV] /\ bpi' = bpi + 1
      /\ spv' = [spv EXCEPT ![spi] = Sm!D!NullV]
  BY <1>1, Inst, B!RvP2357, Sm!RvP2357 DEF Joint
<1>3. /\ kept \subseteq Nat /\ bpi \in Nat
      /\ \A k \in kept : k # bpi => pos[k] # pos[bpi]
      /\ \A k \in kept : k \in DOMAIN bpv /\ pos[k] \in DOMAIN spv
  BY RowFacts, WidthsGiveSlots DEF RowP, Widths, SlotsInRange, B!RvVI, Sm!RvVI, B!RvDom, Sm!RvDom
<1>4. spv'[pos[bpi]] = Ren(bpv'[bpi])
  BY <1>1, <1>2, <1>3 DEF Ren, B!D!NullV, Sm!D!NullV, B!D!A!NullV, Sm!D!A!NullV
<1>5. \A k \in kept \ {bpi} : bpv'[k] = bpv[k] /\ spv'[pos[k]] = spv[pos[k]]
  BY <1>1, <1>2, <1>3
<1>. QED BY <1>2, <1>3, <1>4, <1>5, ExtendValue

LEMMA RemovedStep ==
  ASSUME RowP, Widths, BAlone, bdpc \in FP, PVA, B!RvVI
  PROVE PVA'
<1>1. B!ClientStep /\ UNCHANGED spv /\ bpi \in Nat \ kept /\ kept \subseteq Nat
  BY sValueFrame, RowFacts DEF BAlone, BOK, B!RSt, FP
<1>d. kept \subseteq DOMAIN bpv
  BY WidthsGiveSlots DEF Widths, SlotsInRange, B!RvVI, B!RvDom
<1>2. CASE bdpc \in Tests
  BY <1>1, <1>2, Inst, B!RvParseKeep DEF Tests, PVA
<1>3. CASE bdpc = "P2357"
  BY <1>1, <1>3, <1>d, Inst, B!RvP2357, SkipValue
<1>4. CASE bdpc = "P2821"
  BY <1>1, <1>4, <1>d, Inst, B!RvP2821, SkipValue
<1>. QED BY <1>2, <1>3, <1>4 DEF FP, Tests

LEMMA DriverContinues ==
  ASSUME RowP, LP, PInv, B!ClientStep, bdpc \in FP, bpi <= Len(BR)
  PROVE bdpc' \in FP
<1>1. FPRel /\ B!IDP /\ B!RA BY DEF LP, PInv
<1>2. Len(BR) \in Nat BY RowFacts
<1>3. /\ bprow = BR /\ bpi \in Nat /\ bprow[bpi][2][1] = "$"
      /\ bprow[bpi][2][2] \in DOMAIN bcs
  BY <1>1, <1>2, Facts DEF FPRel, RowP, Key, B!RA
<1>4. bdpc = "P6542" => bdpc' = "P2672"
  BY <1>1, <1>2, <1>3, Inst, Facts, B!FieldStep DEF B!FK
<1>5. /\ bdpc = "P2672" => bdpc' = "P2695"
      /\ bdpc = "P2695" => bdpc' \in Writes
      /\ bdpc \in Writes => bdpc' = "P6542"
  BY <1>1, <1>2, <1>3, Inst, Facts, B!FieldStep DEF B!FK, Writes
<1>. QED BY <1>4, <1>5 DEF FP, Writes

\* Symbolic step induction on the conditional product, with no Q60 cutoff.
\* RowP gives ordered deletion and ID alignment. Widths give parse domains.
\* LP supplies both IDP and RP and fixes the two entry rows. PInv supplies
\* FPRel, status classes and the structural product relations (PStep and
\* PStutter preserve it). Each RvVI is local to one run (RvSpec under CP).
\* This is neither a temporal theorem nor a product reachability result.
\* KeyRead is required only on the joint P2821 branch. RootImportKey
\* derives it given historical selected heads for the referenced IDs,
\* equal head texts fixed by vr, and both conditional installed reads.
\* ImportKeyRead requires prefix delivery of only the chosen text to
\* each referenced ID. Neither RowP nor matching a selected head alone
\* gives that history. The step proof does not require text identity
\* when the paired reads already agree under vr.
THEOREM ParseStep ==
  ASSUME RowP, Widths, LP, PInv, InParse, [PNext]_pv, B!RvVI, Sm!RvVI,
         (Joint /\ bdpc = "P2821") => KeyRead
  PROVE InParse' \/ Ready'
<1>1. bdpc \in FP /\ SmallInit /\ PVA BY DEF InParse
<1>2. SmallInit' BY <1>1, ParseInitStep
<1>3. ~(BEdge \/ SEdge) /\ ~SAlone
  <2>1. sdpc \in FP BY <1>1 DEF PInv
  <2>2. BEdge => bdpc \in {"idle", "ret"} BY Inst, B!EdgeKeeps DEF BEdge
  <2>3. SEdge => sdpc \in {"idle", "ret"} BY Inst, Sm!EdgeKeeps DEF SEdge
  <2>. QED BY <1>1, <2>1, <2>2, <2>3 DEF SAlone, SOK, Sm!RSt, FP
<1>4. CASE BProd \/ SProd \/ UNCHANGED pv
  BY <1>1, <1>2, <1>4, GapProd DEF InParse, PVA
<1>5. CASE BAlone
  <2>1. B!ClientStep /\ bpi <= Len(BR)
    BY <1>1, <1>5 DEF BAlone, BOK, B!RSt, FP
  <2>. QED BY <1>1, <1>2, <1>5, <2>1, DriverContinues, RemovedStep DEF InParse
<1>6. CASE Joint
  <2>1. bpi \in kept \/ bpi > Len(BR) BY <1>1, <1>6 DEF Joint, JOK, FP
  <2>2. CASE bpi > Len(BR) BY <1>1, <1>6, <2>2, EnterReady
  <2>3. CASE bpi \in kept
    <3>1. B!ClientStep /\ Sm!ClientStep BY <1>6 DEF Joint
    <3>2. bpi <= Len(BR) BY <2>3 DEF RowP
    <3>3. bdpc' \in FP BY <1>1, <3>1, <3>2, DriverContinues
    <3>4. PVA'
      <4>1. CASE bdpc = "P2821" BY <1>1, <1>6, <4>1, SymbolStep
      <4>2. CASE bdpc = "P2357" BY <1>1, <1>6, <2>3, <4>2, NullStep
      <4>3. CASE bdpc \in Tests
        <5>1. sdpc = bdpc BY <1>1, <2>3, KeptAlignment
        <5>2. UNCHANGED <<bpi, bpv, spv>>
          BY <3>1, <4>3, <5>1, Inst, B!RvParseKeep, Sm!RvParseKeep DEF Tests
        <5>. QED BY <1>1, <5>2 DEF PVA
      <4>. QED BY <1>1, <4>1, <4>2, <4>3 DEF FP, Tests
    <3>. QED BY <1>2, <3>3, <3>4 DEF InParse
  <2>. QED BY <2>1, <2>2, <2>3
<1>. QED BY <1>3, <1>4, <1>5, <1>6 DEF PNext

====
