---- MODULE RootCloseCount ----
EXTENDS WireAlign, RootCloseSync

\* The committed schedule has no Promise tasks. It preserves the shape
\* (not the row contents) of the regular queue. No Q60 cutoff is used.
\* The pending equation is the NP = 0 accounting conjunct of CountStep,
\* stated in H's committed fields. Its reachability is not proved here.
SchedulePending ==
  K(pend, "pend") = (IF rs = "done" THEN 0 ELSE 1) + SI + Len(SR)

THEOREM ScheduleIdleCount ==
  ASSUME cpc = "idle", Sq(imp), Sq(reg), SchedulePending, rdone <=> rs = "done"
  PROVE pend = (IF rdone THEN 0 ELSE 1) + Len(imp) + Len(reg)
<1>1. Len(imp) \in Nat /\ Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>2. SR \in [1 .. Len(reg) -> {0, 1}] BY DEF SR, K
<1>3. SR \in Seq({0, 1}) BY <1>1, <1>2, SeqDef
<1>4. Len(SR) = Len(reg) BY <1>1, <1>2, <1>3, LenProperties
<1>. QED BY <1>4 DEF SchedulePending, SI, K

\* EndWalk commits schedule completion after the final caller return.
\* A field return keeps the walking status.
THEOREM EndWalkSync ==
  ASSUME EndWalk, rs = "walking", rdone <=> ck.rcur > NF
  PROVE cpc' = "idle" /\ (rdone' <=> rs' = "done")
BY DEF EndWalk

\* Exact close boundary. SchedulePending remains a premise of this theorem,
\* not an invariant established for all H runs by this module.
THEOREM LiveCloseIdleCount ==
  ASSUME Sq(imp), Sq(reg), SchedulePending, rdone <=> rs = "done",
         Sched, S!FlushEnd, st # "closed", st' = "closed"
  PROVE /\ pend = (IF rdone THEN 0 ELSE 1) + Len(imp) + Len(reg)
        /\ rdone /\ pend' = 0 /\ imp = <<>> /\ reg = <<>>
<1>1. cpc = "idle" /\ pend' = pend BY DEF Sched, callerV
<1>2. pend = 0 BY <1>1 DEF S!FlushEnd, K
<1>3. pend = (IF rdone THEN 0 ELSE 1) + Len(imp) + Len(reg)
  BY <1>1, ScheduleIdleCount
<1>4. Len(imp) \in Nat /\ Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>5. rdone /\ Len(imp) = 0 /\ Len(reg) = 0 BY <1>2, <1>3, <1>4
<1>. QED BY <1>1, <1>2, <1>3, <1>5, SqIs, WG!SeqFacts


\* At an idle caller the committed queues are the materialized queues.
\* The projection only relabels regular rows, even after a tail is taken.
LOCAL RegShape(q) == [i \in 1 .. Len(q) |-> IF q[i].obj THEN 0 ELSE 1]

LEMMA RegShapeLen ==
  ASSUME NEW q, Sq(q)
  PROVE Len(RegShape(q)) = Len(q)
<1>1. Len(q) \in Nat BY SqIs, WG!SeqFacts
<1>2. RegShape(q) \in [1 .. Len(q) -> {0, 1}] BY DEF RegShape
<1>3. RegShape(q) \in Seq({0, 1}) BY <1>1, <1>2, SeqDef
<1>. QED BY <1>1, <1>2, <1>3, LenProperties

LEMMA IdleProjection ==
  ASSUME cpc = "idle", cpc' = "idle", Sq(reg), Sq(reg')
  PROVE /\ K(pend, "pend") = pend /\ K(pend, "pend")' = pend'
        /\ SI = Len(imp) /\ SI' = Len(imp')
        /\ Len(SR) = Len(reg) /\ Len(SR') = Len(reg')
<1>1. SR = RegShape(reg) /\ SR' = RegShape(reg') BY DEF SR, K, RegShape
<1>2. Len(RegShape(reg)) = Len(reg) /\ Len(RegShape(reg')) = Len(reg') BY RegShapeLen
<1>. QED BY <1>1, <1>2 DEF SI, K

\* In H there are no Promise tasks, and the live flushes write only
\* imports and regular rows (no hint or ledger rows). Neither capacity
\* outcome changes the queue or pending delta. No raw root flag premise
\* is needed here: the equation uses the committed schedule status.
LEMMA FlushImpPendingDelta ==
  ASSUME Sq(imp), FlushImp
  PROVE /\ cpc = "idle" /\ cpc' = "idle"
        /\ UNCHANGED <<reg, rs>>
        /\ Len(imp') = Len(imp) - 1 /\ pend' = pend - 1
<1>1. imp # <<>> /\ imp' = Tail(imp) BY DEF FlushImp
<1>2. Len(Tail(imp)) = Len(imp) - 1 BY <1>1, SqIs, WG!SeqFacts
<1>. QED BY <1>1, <1>2 DEF FlushImp, Write

LEMMA FlushRegPendingDelta ==
  ASSUME Sq(reg), FlushReg
  PROVE /\ cpc = "idle" /\ cpc' = "idle"
        /\ UNCHANGED <<imp, rs>> /\ Sq(reg')
        /\ Len(reg') = Len(reg) - 1 /\ pend' = pend - 1
<1>1. reg # <<>> /\ reg' = Tail(reg) BY DEF FlushReg
<1>2. Sq(Tail(reg)) /\ Len(Tail(reg)) = Len(reg) - 1 BY <1>1, SqIs, WG!SeqFacts
<1>. QED BY <1>1, <1>2 DEF FlushReg, Write

THEOREM SchedulerPendingStep ==
  ASSUME Sq(imp), Sq(reg), SchedulePending, Sched \/ FlushImp \/ FlushReg
  PROVE SchedulePending'
<1>0. Len(imp) \in Nat /\ Len(reg) \in Nat BY SqIs, WG!SeqFacts
<1>1. CASE Sched
  <2>1. cpc = "idle" /\ cpc' = "idle" /\ UNCHANGED <<pend, imp, reg>>
    BY <1>1 DEF Sched, callerV
  <2>2. rs' = "done" <=> rs = "done" BY <1>1, SchedStatus
  <2>. QED BY <2>1, <2>2 DEF SchedulePending, K, SI, SR
<1>2. CASE FlushImp
  <2>1. /\ cpc = "idle" /\ cpc' = "idle" /\ UNCHANGED <<reg, rs>>
        /\ Len(imp') = Len(imp) - 1 /\ pend' = pend - 1
    BY <1>2, FlushImpPendingDelta
  <2>2. /\ K(pend, "pend") = pend /\ K(pend, "pend")' = pend'
        /\ SI = Len(imp) /\ SI' = Len(imp')
        /\ Len(SR) = Len(reg) /\ Len(SR') = Len(reg')
    BY <2>1, IdleProjection
  <2>3. pend = (IF rs = "done" THEN 0 ELSE 1) + Len(imp) + Len(reg)
    BY <2>2 DEF SchedulePending
  <2>4. pend' = (IF rs' = "done" THEN 0 ELSE 1) + Len(imp') + Len(reg')
    BY ONLY <1>0, <2>1, <2>3
  <2>. QED BY ONLY <2>2, <2>4 DEF SchedulePending
<1>3. CASE FlushReg
  <2>1. /\ cpc = "idle" /\ cpc' = "idle" /\ UNCHANGED <<imp, rs>> /\ Sq(reg')
        /\ Len(reg') = Len(reg) - 1 /\ pend' = pend - 1
    BY <1>3, FlushRegPendingDelta
  <2>2. /\ K(pend, "pend") = pend /\ K(pend, "pend")' = pend'
        /\ SI = Len(imp) /\ SI' = Len(imp')
        /\ Len(SR) = Len(reg) /\ Len(SR') = Len(reg')
    BY <2>1, IdleProjection
  <2>3. pend = (IF rs = "done" THEN 0 ELSE 1) + Len(imp) + Len(reg)
    BY <2>2 DEF SchedulePending
  <2>4. pend' = (IF rs' = "done" THEN 0 ELSE 1) + Len(imp') + Len(reg')
    BY ONLY <1>0, <2>1, <2>3
  <2>. QED BY ONLY <2>2, <2>4 DEF SchedulePending
<1>. QED BY <1>1, <1>2, <1>3

====
