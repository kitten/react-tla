---- MODULE RootCallerPending ----
EXTENDS RootCloseCount

\* L5369 charges pending. At pc L5370 and L5371 the charge has no row;
\* L5370 reserves the ID and L5371 materializes the import.
PendingReservation == IF cpc = "sym" /\ pc \in {"L5370", "L5371"} THEN 1 ELSE 0

\* E7687 materializes the root row before E7821 marks its task complete.
RootDebt == IF rdone \/ cpc = "E7821" THEN 0 ELSE 1

RawPending == pend = RootDebt + Len(imp) + Len(reg) + PendingReservation
CallerLedger == RawPending /\ SchedulePending

LEMMA AppendLength ==
  ASSUME NEW q, NEW x, Sq(q)
  PROVE Sq(Append(q, x)) /\ Len(Append(q, x)) = Len(q) + 1
BY SqIs, WG!AppSeq DEF Sq, WG!IsSeq

LEMMA SymbolPending ==
  ASSUME Sq(imp), Sq(reg), RawPending, C!SymStep
  PROVE RawPending' /\ Sq(imp') /\ Sq(reg')
<1>1. Len(imp) \in Nat /\ Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>2. /\ cpc = "sym" /\ UNCHANGED <<cpc, rdone, reg>>
       /\ \/ C!B!L5352 \/ C!B!L5353 \/ C!B!L5357 \/ C!B!L5359
          \/ C!B!L5369 \/ C!B!L5370 \/ C!B!L5371 \/ C!B!L5373 \/ C!B!L5374
  BY DEF C!SymStep, C!callerVars
<1>3. RootDebt' = RootDebt /\ RootDebt \in Nat BY <1>2 DEF RootDebt
<1>4. pend = RootDebt + Len(imp) + Len(reg) + PendingReservation BY DEF RawPending
<1>5. reg' = reg BY <1>2
<1>6. CASE C!B!L5369
  <2>1. pend' = pend + 1 /\ imp' = imp /\ PendingReservation = 0 /\ PendingReservation' = 1
    BY <1>2, <1>6 DEF C!B!L5369, PendingReservation
  <2>2. pend' = RootDebt' + Len(imp') + Len(reg') + PendingReservation'
    BY ONLY <1>1, <1>3, <1>4, <1>5, <2>1
  <2>. QED BY <1>5, <2>1, <2>2 DEF RawPending
<1>7. CASE C!B!L5371
  <2>1. imp' = Append(imp, C!B!SymRow(sid, name)) /\ pend' = pend
        /\ PendingReservation = 1 /\ PendingReservation' = 0
    BY <1>2, <1>7 DEF C!B!L5371, PendingReservation
  <2>2. Sq(imp') /\ Len(imp') = Len(imp) + 1 BY <2>1, AppendLength
  <2>3. pend' = RootDebt' + Len(imp') + Len(reg') + PendingReservation'
    BY ONLY <1>1, <1>3, <1>4, <1>5, <2>1, <2>2
  <2>. QED BY <1>5, <2>2, <2>3 DEF RawPending
<1>8. CASE C!B!L5370
  <2>1. UNCHANGED <<pend, imp, PendingReservation>> BY <1>2, <1>8 DEF C!B!L5370, PendingReservation
  <2>. QED BY <1>2, <1>3, <2>1 DEF RawPending
<1>9. CASE C!B!L5352 \/ C!B!L5353 \/ C!B!L5357 \/ C!B!L5359 \/ C!B!L5373 \/ C!B!L5374
  <2>1. UNCHANGED <<pend, imp, PendingReservation>>
    BY <1>2, <1>9 DEF C!B!L5352, C!B!L5353, C!B!L5357, C!B!L5359,
                      C!B!L5373, C!B!L5374, PendingReservation
  <2>. QED BY <1>2, <1>3, <2>1 DEF RawPending
<1>. QED BY <1>2, <1>6, <1>7, <1>8, <1>9

LEMMA RootEnqueuePending ==
  ASSUME Sq(imp), Sq(reg), RawPending, ~rdone, C!E7687
  PROVE RawPending' /\ Sq(imp') /\ Sq(reg')
<1>1. Len(imp) \in Nat /\ Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>2. /\ UNCHANGED <<pend, imp>>
       /\ reg' = Append(reg, C!ObjRow(rid, rtoks))
       /\ RootDebt = 1 /\ RootDebt' = 0 /\ PendingReservation = 0 /\ PendingReservation' = 0
  BY DEF C!E7687, C!symVars, RootDebt, PendingReservation
<1>3. Sq(reg') /\ Len(reg') = Len(reg) + 1 BY <1>2, AppendLength
<1>. QED BY <1>1, <1>2, <1>3 DEF RawPending

LEMMA RootCompletePending ==
  ASSUME Sq(imp), Sq(reg), RawPending, C!E7821
  PROVE RawPending' /\ Sq(imp') /\ Sq(reg')
BY DEF C!E7821, C!symVars, RawPending, RootDebt, PendingReservation

\* Neither caller-internal mutation changes the committed schedule.
LEMMA CallerKeepsSaved ==
  ASSUME CallerStep, SchedulePending
  PROVE SchedulePending'
<1>1. cpc # "idle" /\ cpc' # "idle" /\ UNCHANGED <<ck, rs>>
  BY DEF CallerStep, C!R3668, C!Enter, C!R3686, C!E7687, C!E7821,
         C!SymStep, C!SymRet, C!callerVars, schedV, joinV
<1>. QED BY <1>1 DEF SchedulePending, K, SI, SR

\* At the return boundary, both transient terms have cleared. EndWalk
\* selects the live queues and uses the saved cursor to commit root status.
THEOREM ReturnPending ==
  ASSUME Sq(imp), Sq(reg), RawPending, WalkSync, EndWalk
  PROVE CallerLedger'
<1>1. cpc = "ret" /\ cpc' = "idle" /\ UNCHANGED <<pend, imp, reg, rdone>>
  BY DEF EndWalk
<1>2. RawPending' BY <1>1 DEF RawPending, RootDebt, PendingReservation
<1>3. WalkSync' BY ReturnSync
<1>4. rdone' <=> rs' = "done" BY <1>1, <1>3 DEF WalkSync
<1>5. Len(imp') \in Nat /\ Len(reg') \in Nat BY <1>1, SqIs, WG!SeqFacts
<1>6. SR' \in [1 .. Len(reg') -> {0, 1}] BY <1>1 DEF SR, K
<1>7. SR' \in Seq({0, 1}) BY <1>5, <1>6, SeqDef
<1>8. Len(SR') = Len(reg') BY <1>5, <1>6, <1>7, LenProperties
<1>9. pend' = (IF rdone' THEN 0 ELSE 1) + Len(imp') + Len(reg')
  BY <1>1, <1>2, <1>5 DEF RawPending, RootDebt, PendingReservation
<1>10. /\ K(pend, "pend")' = pend' /\ K(imp, "imp")' = imp' /\ K(reg, "reg")' = reg'
       /\ SI' = Len(imp')
  BY <1>1 DEF K, SI
<1>11. SchedulePending' BY ONLY <1>8, <1>4, <1>9, <1>10 DEF SchedulePending
<1>. QED BY ONLY <1>2, <1>11 DEF CallerLedger

THEOREM LiveCallerPending ==
  ASSUME Sq(imp), Sq(reg), CallerLedger, WalkSync, CallerStep
  PROVE CallerLedger' /\ Sq(imp') /\ Sq(reg')
<1>1. SchedulePending' BY CallerKeepsSaved DEF CallerLedger
<1>2. RawPending BY DEF CallerLedger
<1>3. C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymStep \/ C!SymRet
  BY DEF CallerStep
<1>4. CASE C!SymStep BY <1>1, <1>2, <1>4, SymbolPending DEF CallerLedger
<1>5. CASE C!E7687
  <2>1. ~rdone BY <1>5 DEF WalkSync, C!E7687
  <2>. QED BY <1>1, <1>2, <1>5, <2>1, RootEnqueuePending DEF CallerLedger
<1>6. CASE C!E7821 BY <1>1, <1>2, <1>6, RootCompletePending DEF CallerLedger
<1>7. CASE C!R3668 \/ C!R3686 \/ C!SymRet
  <2>1. UNCHANGED <<pend, imp, reg, rdone>>
    BY <1>7 DEF C!R3668, C!R3686, C!SymRet, C!symVars
  <2>2. RootDebt' = RootDebt
    BY <1>7, <2>1 DEF C!R3668, C!Enter, C!R3686, C!SymRet, RootDebt
  <2>3. PendingReservation = 0 /\ PendingReservation' = 0
    BY <1>7 DEF C!R3668, C!Enter, C!R3686, C!SymRet, PendingReservation
  <2>. QED BY <1>1, <1>2, <2>1, <2>2, <2>3 DEF CallerLedger, RawPending
<1>. QED BY <1>3, <1>4, <1>5, <1>6, <1>7

====
