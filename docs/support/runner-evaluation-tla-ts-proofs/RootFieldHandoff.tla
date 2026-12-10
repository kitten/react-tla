---- MODULE RootFieldHandoff ----
EXTENDS RootListProj

\* Product spelling of RootFieldWrite!InitGuard. Use the already
\* instantiated RootRow effects, not a second pair of live instances.
SKey == sprow[spi][2][2]
SmallInit == sdpc = "P2821" => scs[SKey] = "init"

LEMMA KeptAlignment ==
  ASSUME RowP, PInv, bdpc \in FP, bpi \in kept
  PROVE /\ sdpc = bdpc /\ spi = pos[bpi]
        /\ bprow = BR /\ sprow = SR
        /\ bpi \in 1 .. Len(BR) /\ spi \in 1 .. Len(SR)
        /\ bprow[bpi][2][1] = "$" /\ sprow[spi][2][1] = "$"
        /\ SKey = sg[Key(bpi)] /\ SKey \in DOMAIN scs
        /\ Cl(scs[SKey]) = Cl(bcs[Key(bpi)])
<1>1. FPRel /\ CsK /\ Sm!RA BY DEF PInv
<1>2. spi = pos[bpi] BY <1>1, PosAt DEF FPRel
<1>3. SKey = sg[Key(bpi)] /\ Key(bpi) \in KI /\ SKey \in Ids
  BY <1>1, <1>2, RowFacts DEF RowP, FPRel, SKey
<1>4. DOMAIN scs = Ids BY <1>1, Facts DEF Sm!RA
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF RowP, FPRel, CsK

\* Every joint field step either processes a kept slot or exits at the
\* end. Only the live P2695 branch can establish SmallInit nonvacuously.
THEOREM JointFieldInit ==
  ASSUME RowP, PInv, LP, Joint, bdpc \in FP
  PROVE /\ SmallInit'
        /\ bdpc = "P2695" =>
             /\ UNCHANGED <<spi, sprow>>
             /\ bcs[Key(bpi)] = "pending" => sdpc' = "P2357"
             /\ bcs[Key(bpi)] # "pending" => sdpc' = "P2821"
<1>1. FPRel /\ Sm!IDP /\ Sm!ClientStep /\ (bpi \in kept \/ bpi > Len(BR))
  BY DEF PInv, LP, Joint, JOK, FP
<1>2. Len(SR) \in Nat /\ Len(BR) \in Nat BY RowFacts
<1>3. CASE bpi \in kept
  <2>1. /\ sdpc = bdpc /\ sprow = SR /\ spi \in 1 .. Len(SR)
        /\ sprow[spi][2][1] = "$" /\ SKey \in DOMAIN scs
        /\ Cl(scs[SKey]) = Cl(bcs[Key(bpi)])
    BY <1>3, KeptAlignment
  <2>2. /\ UNCHANGED sprow
        /\ sdpc = "P6542" => sdpc' = "P2672"
        /\ sdpc = "P2672" => sdpc' = "P2695"
        /\ sdpc \in {"P2357", "P2821"} => sdpc' = "P6542"
        /\ sdpc = "P2695" =>
             /\ UNCHANGED spi
             /\ scs[SKey] = "pending" => sdpc' = "P2357"
             /\ scs[SKey] # "pending" => sdpc' = "P2821" /\ scs'[SKey] = "init"
    BY <1>1, <1>2, <2>1, Inst, Facts, Sm!FieldStep DEF SKey, Sm!FK
  <2>3. (scs[SKey] = "pending") = (bcs[Key(bpi)] = "pending")
    BY <2>1, ClStep
  <2>. QED BY <2>1, <2>2, <2>3 DEF FP, SmallInit, SKey
<1>4. CASE bpi > Len(BR)
  <2>1. bdpc = "P6542" /\ sdpc = "P6542" /\ sprow = SR /\ spi \in 1 .. Len(SR) + 1
    BY <1>1, <1>2, <1>4 DEF FPRel, RowP
  <2>2. spi > Len(SR) BY <1>1, <1>4, <2>1, PosEnd DEF FPRel
  <2>3. sdpc' = "P1237" BY <1>1, <1>2, <2>1, <2>2, Inst, Facts, Sm!FieldStep
  <2>. QED BY <2>1, <2>3 DEF SmallInit
<1>. QED BY <1>1, <1>3, <1>4

\* Frame exactly the inputs of the guard. A Bg-alone parse step is
\* a removed-field step by BOK, regardless of which key it reads.
THEOREM InterveningFrame ==
  ASSUME PInv, bdpc \in FP, [PNext]_pv, ~Joint
  PROVE UNCHANGED <<sdpc, sprow, spi, scs[SKey]>>
<1>1. sdpc \in FP BY DEF PInv
<1>2. ~BEdge /\ ~SEdge
  <2>1. BEdge => bdpc \in {"idle", "ret"} BY Inst, B!EdgeKeeps DEF BEdge
  <2>2. SEdge => sdpc \in {"idle", "ret"} BY Inst, Sm!EdgeKeeps DEF SEdge
  <2>. QED BY <1>1, <2>1, <2>2 DEF FP
<1>3. ~SAlone BY <1>1 DEF SAlone, SOK, Sm!RSt, FP
<1>4. CASE BProd \/ BAlone \/ UNCHANGED pv
  <2>1. UNCHANGED Sm!vars BY <1>4 DEF BProd, BAlone, pv
  <2>2. UNCHANGED <<sdpc, sprow, spi, scs>> BY <2>1, SFrame
  <2>. QED BY <2>2 DEF SKey
<1>5. CASE SProd
  <2>1. UNCHANGED <<sdpc, sprow, spi, scs>> BY <1>5, Inst, Sm!ProducerKeeps DEF SProd
  <2>. QED BY <2>1 DEF SKey
<1>. QED BY <1>2, <1>3, <1>4, <1>5 DEF PNext

THEOREM ParseInitStep ==
  ASSUME RowP, PInv, LP, bdpc \in FP, SmallInit, [PNext]_pv
  PROVE SmallInit'
<1>1. CASE Joint BY <1>1, JointFieldInit
<1>2. CASE ~Joint BY <1>2, InterveningFrame DEF SmallInit
<1>. QED BY <1>1, <1>2

\* Readiness, not value agreement. Widths put the aligned cursors in
\* the write slots of the one-run interface. ID renaming sg identifies
\* the field chunks, not the registry text stored in them.
THEOREM PairedWriteGuard ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs,
         PInv, Joint, bdpc = "P2821", SmallInit
  PROVE /\ bpi \in kept /\ sdpc = "P2821" /\ spi = pos[bpi]
        /\ bpi \in 1 .. NFb /\ spi \in 1 .. NFs
        /\ bcs[bprow[bpi][2][2]] = "init" /\ scs[SKey] = "init"
<1>1. FPRel /\ (bpi \in kept \/ bpi > Len(BR)) BY DEF PInv, Joint, JOK, FP
<1>0. bpi \in Nat /\ Len(BR) \in Nat BY <1>1, RowFacts DEF FPRel
<1>a. bpi <= Len(BR) BY <1>1 DEF FPRel
<1>2. bpi \in kept BY <1>0, <1>1, <1>a
<1>3. /\ sdpc = bdpc /\ spi = pos[bpi] /\ bprow = BR
      /\ bpi \in 1 .. Len(BR) /\ spi \in 1 .. Len(SR)
  BY <1>2, KeptAlignment DEF FP
<1>. QED BY <1>1, <1>2, <1>3 DEF SmallInit, FPRel, Key

\* A structural witness, not a reachability claim. The second kept
\* slot is displaced and its chunk ID renamed; equal classes still
\* admit a resolved follower when the driver is initialized.
THEOREM ClassWitness ==
  /\ RowPOf({1, 3}, ExPos, ExSg, {2}, ExBR, ExSR)
  /\ ExPos[3] = 2 /\ ExBR[3][2][2] = 2
  /\ ExSR[2][2][2] = ExSg[2] /\ ExSg[2] = 1
  /\ Cl("init") = Cl("resolved") /\ "init" # "resolved"
BY RowPSat DEF ExPos, ExBR, ExSR, ExSg, Ids, Cl
====
