---- MODULE RootCloseCount ----
EXTENDS WireAlign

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

====
