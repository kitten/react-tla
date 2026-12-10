---- MODULE RootPendingRun ----
EXTENDS RootCallerPending, IdpClient

\* CP is the reusable H typing premise: positive natural NF and a finite
\* Pool of at most three keys. It does not bound NF or the run length.
ProducerQueues == Sq(imp) /\ Sq(reg)

LEMMA QueueTypesSpec ==
  ASSUME CP
  PROVE Spec => []ProducerQueues
<1>1. HI => ProducerQueues BY DEF HI, HP, IsSq, Sq, Range, ProducerQueues
<1>. QED BY <1>1, HSpec, PTL

LEMMA PendingInit ==
  ASSUME Init
  PROVE CallerLedger
<1>1. /\ cpc = "idle" /\ pend = 1 /\ imp = <<>> /\ reg = <<>>
       /\ ~rdone /\ rs = "pending" /\ pc = "idle"
  BY DEF Init, S!Start
<1>2. RawPending BY <1>1, EmptySq DEF RawPending, RootDebt, PendingReservation
<1>3. K(pend, "pend") = 1 /\ SI = 0 /\ SR = <<>>
  BY <1>1, EmptySq DEF Init, S!Start, K, SI
<1>4. SchedulePending BY <1>1, <1>3, EmptySq DEF SchedulePending
<1>. QED BY <1>2, <1>4 DEF CallerLedger

\* The post-state projection reads the pre-state live fields, not old ck.
LEMMA BeginPending ==
  ASSUME BeginWalk, CallerLedger
  PROVE CallerLedger'
<1>1. /\ cpc = "idle" /\ cpc' = "R3668"
       /\ ck'.pend = pend /\ ck'.imp = imp /\ ck'.reg = reg
       /\ UNCHANGED <<pend, imp, reg, rdone, rs>>
  BY DEF BeginWalk, Begin, Snap, schedV
<1>2. /\ K(pend, "pend")' = K(pend, "pend")
       /\ K(imp, "imp")' = K(imp, "imp")
       /\ K(reg, "reg")' = K(reg, "reg")
  BY <1>1 DEF K
<1>3. /\ RootDebt' = RootDebt /\ PendingReservation' = PendingReservation
  BY <1>1 DEF RootDebt, PendingReservation
<1>. QED BY <1>1, <1>2, <1>3 DEF CallerLedger, RawPending, SchedulePending, SI, SR

LEMMA PendingFrame ==
  ASSUME Client \/ BeginRead \/ Finished \/ UNCHANGED vars, CallerLedger
  PROVE CallerLedger'
<1>1. UNCHANGED <<cpc, ck, rs, pc, rdone, pend, imp, reg>>
  BY DEF Client, BeginRow, ClientStep, EndClient, BeginRead, Finished,
         vars, callerV, schedV, joinV
<1>. QED BY <1>1 DEF CallerLedger, RawPending, RootDebt, PendingReservation, SchedulePending, SI, SR, K

LEMMA PendingStep ==
  ASSUME ProducerQueues, ProducerQueues', WalkSync, WalkSync',
         CallerLedger, [Next]_vars
  PROVE CallerLedger'
<1>1. CASE BeginWalk BY <1>1, BeginPending
<1>2. CASE CallerStep BY <1>2, LiveCallerPending DEF ProducerQueues
<1>3. CASE EndWalk BY <1>3, ReturnPending DEF ProducerQueues, CallerLedger
<1>4. CASE Sched \/ FlushImp \/ FlushReg
  <2>1. cpc = "idle" /\ cpc' = "idle" BY <1>4 DEF Sched, callerV, FlushImp, FlushReg
  <2>2. SchedulePending' BY <1>4, SchedulerPendingStep DEF CallerLedger, ProducerQueues
  <2>3. rdone' <=> rs' = "done" BY <2>1 DEF WalkSync
  <2>4. /\ K(pend, "pend")' = pend' /\ SI' = Len(imp') /\ Len(SR') = Len(reg')
    BY <2>1, IdleProjection DEF ProducerQueues
  <2>5. pend' = (IF rdone' THEN 0 ELSE 1) + Len(imp') + Len(reg')
    BY ONLY <2>2, <2>3, <2>4 DEF SchedulePending
  <2>6. Len(imp') \in Nat /\ Len(reg') \in Nat
    BY SqIs, WG!SeqFacts DEF ProducerQueues
  <2>7. RawPending' BY ONLY <2>1, <2>5, <2>6 DEF RawPending, RootDebt, PendingReservation
  <2>. QED BY ONLY <2>2, <2>7 DEF CallerLedger
<1>5. CASE Client \/ BeginRead \/ Finished \/ UNCHANGED vars BY <1>5, PendingFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF Next, Producer

THEOREM CallerLedgerSpec ==
  ASSUME CP
  PROVE Spec => []CallerLedger
<1>0. NF \in Nat BY DEF CP
<1>1. Spec => [](ProducerQueues /\ WalkSync) BY <1>0, QueueTypesSpec, WalkSyncSpec, PTL
<1>2. Init => CallerLedger BY PendingInit
<1>. QED BY <1>1, <1>2, PendingStep, PTL DEF Spec

THEOREM SchedulePendingSpec ==
  ASSUME CP
  PROVE Spec => []SchedulePending
<1>1. CallerLedger => SchedulePending BY DEF CallerLedger
<1>. QED BY <1>1, CallerLedgerSpec, PTL

\* A fresh producer close, not a statement about delivered or decoded rows.
FreshFlushClose == Sched /\ S!FlushEnd /\ st # "closed" /\ st' = "closed"
ProducerCloseAccounted ==
  /\ cpc = "idle" /\ rs = "done" /\ rdone
  /\ dest /\ pend = 0 /\ pend' = 0 /\ imp = <<>> /\ reg = <<>>

LEMMA CloseAccounting ==
  ASSUME ProducerQueues, SchedulePending, WalkSync, FreshFlushClose
  PROVE ProducerCloseAccounted
<1>1. cpc = "idle" /\ pend' = pend BY DEF FreshFlushClose, Sched, callerV
<1>2. rdone <=> rs = "done" BY <1>1 DEF WalkSync
<1>3. dest /\ pend = 0 BY <1>1 DEF FreshFlushClose, S!FlushEnd, K
<1>4. rdone /\ pend' = 0 /\ imp = <<>> /\ reg = <<>>
  BY <1>2, LiveCloseIdleCount DEF ProducerQueues, FreshFlushClose
<1>. QED BY <1>1, <1>2, <1>3, <1>4 DEF ProducerCloseAccounted

THEOREM ProducerCloseSpec ==
  ASSUME CP
  PROVE Spec => [][FreshFlushClose => ProducerCloseAccounted]_vars
<1>0. NF \in Nat BY DEF CP
<1>1. Spec => [](ProducerQueues /\ SchedulePending /\ WalkSync)
  BY <1>0, QueueTypesSpec, SchedulePendingSpec, WalkSyncSpec, PTL
<1>. QED BY <1>1, CloseAccounting, PTL

\* Q60: no bounded trace reduction is needed. The actual H Next
\* disjunction is exhaustive independently of NF and run length.
ClosedQueues == st = "closed" => imp = <<>> /\ reg = <<>>

\* A closed request need not be globally quiet. Remember just enough of
\* the close result to prevent any restart of the row-producing walk.
ClosedWalkFence == st = "closed" => cpc = "idle" /\ rs = "done" /\ ph # "walk"

LEMMA ClosedSchedFence ==
  ASSUME Sched, st = "closed", ClosedWalkFence, ClosedQueues
  PROVE ClosedWalkFence' /\ ClosedQueues'
<1>1. cpc' = "idle" /\ UNCHANGED <<imp, reg>> BY DEF Sched, callerV
<1>2. ph # "walk" /\ rs = "done" BY DEF ClosedWalkFence
<1>3. rs' = "done" /\ ph' # "walk"
  BY <1>2 DEF Sched, S!RunFirst, S!RunWorkMic, S!RunWorkMac, S!RunOpen,
              S!Pipe, S!Drain, S!Flow, S!RetryRoot, S!EndRetry, S!ImpDone,
              S!RegDone, S!FlushEnd, S!Snapshot
<1>. QED BY <1>1, <1>3 DEF ClosedWalkFence, ClosedQueues

LEMMA ClosedStep ==
  ASSUME [Next]_vars, ClosedWalkFence, ClosedQueues,
         FreshFlushClose => ProducerCloseAccounted
  PROVE ClosedWalkFence' /\ ClosedQueues'
<1>1. CASE Sched /\ st # "closed"
  <2>1. st' = "closed" => S!FlushEnd
    BY <1>1 DEF Sched, S!RunFirst, S!RunWorkMic, S!RunWorkMac, S!RunOpen,
                S!Pipe, S!Drain, S!RetryRoot, S!EndRetry, S!ImpDone, S!RegDone
  <2>2. st' = "closed" => rs = "done" /\ imp = <<>> /\ reg = <<>>
    BY <1>1, <2>1 DEF FreshFlushClose, ProducerCloseAccounted
  <2>3. st' = "closed" => rs' = "done" /\ ph' = "idle"
    BY <2>1, <2>2 DEF S!FlushEnd
  <2>4. cpc' = "idle" /\ UNCHANGED <<imp, reg>>
    BY <1>1 DEF Sched, callerV
  <2>. QED BY <2>2, <2>3, <2>4 DEF ClosedWalkFence, ClosedQueues
<1>2. CASE Sched /\ st = "closed" BY <1>2, ClosedSchedFence
<1>3. CASE BeginWalk \/ CallerStep \/ EndWalk
  <2>1. st # "closed"
    BY <1>3 DEF ClosedWalkFence, BeginWalk, CallerStep, EndWalk
  <2>2. st' = st BY <1>3 DEF BeginWalk, CallerStep, EndWalk, schedV
  <2>. QED BY <2>1, <2>2 DEF ClosedWalkFence, ClosedQueues
<1>4. CASE FlushImp \/ FlushReg
  <2>1. st # "closed" BY <1>4 DEF ClosedQueues, FlushImp, FlushReg
  <2>2. st' = st BY <1>4 DEF FlushImp, FlushReg
  <2>. QED BY <2>1, <2>2 DEF ClosedWalkFence, ClosedQueues
<1>5. CASE Client \/ BeginRead \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<st, cpc, rs, ph, imp, reg>>
    BY <1>5 DEF Client, BeginRow, ClientStep, EndClient, BeginRead, Finished,
                vars, callerV, schedV
  <2>. QED BY <2>1 DEF ClosedWalkFence, ClosedQueues
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF Next, Producer

THEOREM ClosedQueuesSpec ==
  ASSUME CP
  PROVE Spec => []ClosedQueues
<1>1. Init => ClosedWalkFence /\ ClosedQueues BY DEF Init, S!Start, ClosedWalkFence, ClosedQueues
<1>2. UNCHANGED vars => ~FreshFlushClose BY DEF vars, schedV, FreshFlushClose
<1>3. Spec => [](FreshFlushClose => ProducerCloseAccounted)
  BY <1>2, ProducerCloseSpec, PTL
<1>. QED BY <1>1, <1>3, ClosedStep, PTL DEF Spec

====
