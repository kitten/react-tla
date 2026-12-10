---- MODULE RootWakeStep ----
EXTENDS RootWakeValue

\* Q60: no cutoff. Counts erase which retained slots get written, and
\* chunk IDs do not determine key text. Use the exact live lists, row
\* snapshots and product actions on the existing 0..3 ID domain.
LEMMA ProductKP ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs
  PROVE V!KP
<1>1. \A m, n \in kept : m # n => pos[m] # pos[n]
  <2>. SUFFICES ASSUME NEW m \in kept, NEW n \in kept, m # n
        PROVE pos[m] # pos[n]
    OBVIOUS
  <2>1. m \in Nat /\ n \in Nat BY DEF RowP
  <2>2. m < n \/ n < m BY <2>1
  <2>. QED BY <2>2 DEF RowP
<1>. QED BY <1>1, LinkConst DEF RowP, V!KP, V!Cardinality, Cardinality

\* Only the wake-return branch and the live frame need to cross instances.
LEMMA BgWakeClient ==
  ASSUME B!ClientStep, bdpc = "wake", brpc = "done"
  PROVE V!B!ClientStep
<1>1. B!WakeRet BY Inst, B!ClientBy
<1>2. V!B!WakeRet
  BY <1>1 DEF B!WakeRet, V!B!WakeRet, B!WakeRel, V!B!WakeRel,
       B!Root, V!B!Root, B!D!Root, V!B!D!Root, B!D!Ids, V!B!D!Ids,
       B!D!SymV, V!B!D!SymV, B!D!OvalV, V!B!D!OvalV, B!D!ObjV, V!B!D!ObjV,
       B!D!NullV, V!B!D!NullV, B!D!A!NullV, V!B!D!A!NullV,
       B!D!R!Obj, V!B!D!R!Obj, B!D!R!Sym, V!B!D!R!Sym,
       B!A!Slots, V!B!A!Slots, B!A!FSlots, V!B!A!FSlots, B!A!PSlots, V!B!A!PSlots,
       B!dlocals, V!B!dlocals, B!dwake, V!B!dwake
<1>3. UNCHANGED <<V!B!callerV, V!B!schedV, V!B!joinV, V!B!ghostV>>
  BY DEF B!ClientStep, B!callerV, V!B!callerV, B!schedV, V!B!schedV,
         B!joinV, V!B!joinV, B!ghostV, V!B!ghostV
<1>. QED BY <1>2, <1>3 DEF V!B!ClientStep

LEMMA SmWakeClient ==
  ASSUME Sm!ClientStep, sdpc = "wake", srpc = "done"
  PROVE V!Sm!ClientStep
<1>1. Sm!WakeRet BY Inst, Sm!ClientBy
<1>2. V!Sm!WakeRet
  BY <1>1 DEF Sm!WakeRet, V!Sm!WakeRet, Sm!WakeRel, V!Sm!WakeRel,
       Sm!Root, V!Sm!Root, Sm!D!Root, V!Sm!D!Root, Sm!D!Ids, V!Sm!D!Ids,
       Sm!D!SymV, V!Sm!D!SymV, Sm!D!OvalV, V!Sm!D!OvalV, Sm!D!ObjV, V!Sm!D!ObjV,
       Sm!D!NullV, V!Sm!D!NullV, Sm!D!A!NullV, V!Sm!D!A!NullV,
       Sm!D!R!Obj, V!Sm!D!R!Obj, Sm!D!R!Sym, V!Sm!D!R!Sym,
       Sm!A!Slots, V!Sm!A!Slots, Sm!A!FSlots, V!Sm!A!FSlots, Sm!A!PSlots, V!Sm!A!PSlots,
       Sm!dlocals, V!Sm!dlocals, Sm!dwake, V!Sm!dwake
<1>3. UNCHANGED <<V!Sm!callerV, V!Sm!schedV, V!Sm!joinV, V!Sm!ghostV>>
  BY DEF Sm!ClientStep, Sm!callerV, V!Sm!callerV, Sm!schedV, V!Sm!schedV,
         Sm!joinV, V!Sm!joinV, Sm!ghostV, V!Sm!ghostV
<1>. QED BY <1>2, <1>3 DEF V!Sm!ClientStep

THEOREM JointWakeValueVR ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs,
         PInv, Joint, bdpc = "wake",
         V!VR,
         V!B!RvVI, V!Sm!RvVI, V!VA
  PROVE  V!VA'
<1>1. V!KP BY ProductKP
<1>2. sdpc = "wake" /\ brpc = "done" /\ srpc = "done"
  BY DEF Joint, JOK, FP
<1>3. V!B!ClientStep /\ V!Sm!ClientStep
  BY <1>2, BgWakeClient, SmWakeClient DEF Joint
<1>4. V!AL BY KeptWakeAL
<1>. QED BY <1>1, <1>2, <1>3, <1>4, V!JRetValue

\* WireMatch!PairedWakeKeys supplies MatchedWakeKeys from the paired
\* active import snapshot at the two wake guards.
\* RvVI is local to each run. ReleaseValueRun provides it under each
\* run's CP, which this product-step theorem does not establish.
THEOREM JointWakeValue ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs,
         PInv, Joint, bdpc = "wake",
         MatchedWakeKeys(KK, bprow, sprow, bchead, schead),
         \A c \in KK : vr[c] = c,
         V!B!RvVI, V!Sm!RvVI, V!VA
  PROVE  V!VA'
<1>1. V!VR BY KeptWakeVR
<1>. QED BY <1>1, JointWakeValueVR

THEOREM RemovedWakeValue ==
  ASSUME RowP, Len(BR) = NFb, Len(SR) = NFs,
         PInv, BAlone, bdpc = "wake", brpc = "done",
         V!B!RvVI, V!VA
  PROVE  V!VA'
<1>1. V!KP BY ProductKP
<1>2. V!B!ClientStep BY BgWakeClient DEF BAlone
<1>3. UNCHANGED Sm!vars BY DEF BAlone
<1>4. UNCHANGED sobj
  BY <1>3 DEF Sm!vars, Sm!callerV, Sm!schedV, Sm!clientV, Sm!dstate,
               Sm!dlocals, Sm!dwake, Sm!joinV, Sm!ghostV
<1>5. V!NoKept BY RemovedWakeNoKept
<1>. QED BY <1>1, <1>2, <1>4, <1>5, V!BRetRemoved
====
