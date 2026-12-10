---- MODULE ImportQueueAllocation ----
EXTENDS ImportQueueHead

ProducerAllocated ==
  \A j \in DOMAIN imp : <<imp[j].id, imp[j].ref[2]>> \in Allocation

\* Only between BeginRow and import E3745. A flush may append during
\* that interval, but cannot replace the selected client head.
ImportStart == dpc = "start" /\ dlab = "imp"
StartMatch == ImportStart => chead = Head(iq) /\ drid = chead.id
QueueAllocation == ProducerAllocated /\ AllocatedImports /\ StartMatch

LEMMA ProducerAppend ==
  ASSUME HI, Rank, ProducerAllocated, CallerStep
  PROVE ProducerAllocated' /\ Allocation \subseteq Allocation'
<1>1. HP /\ IsSq(imp) BY DEF HI, HP
<1>2. /\ Allocation \subseteq Allocation'
      /\ (imp' = imp \/ \E r : imp' = Append(imp,r)
                          /\ <<r.id,r.ref[2]>> \in Allocation')
  BY <1>1, CallerAllocation
<1>3. CASE imp' = imp
  BY <1>2, <1>3 DEF ProducerAllocated
<1>4. CASE imp' # imp
  <2>1. PICK r : imp' = Append(imp,r) /\ <<r.id,r.ref[2]>> \in Allocation' BY <1>2, <1>4
  <2>2. /\ Len(imp) \in Nat /\ DOMAIN imp = 1 .. Len(imp)
        /\ DOMAIN imp' = 1 .. Len(imp) + 1
        /\ imp'[Len(imp)+1] = r
        /\ \A j \in DOMAIN imp : imp'[j] = imp[j]
    BY <1>1, <2>1, AppendSq, SqLen
  <2>3. ASSUME NEW j \in DOMAIN imp'
        PROVE <<imp'[j].id, imp'[j].ref[2]>> \in Allocation'
    <3>1. j = Len(imp)+1 \/ j \in DOMAIN imp BY <2>2
    <3>. QED BY <3>1, <2>1, <2>2, <1>2 DEF ProducerAllocated
  <2>. QED BY <1>2, <2>3 DEF ProducerAllocated
<1>. QED BY <1>2, <1>3, <1>4

LEMMA StartNonempty ==
  ASSUME HI, ImportStart
  PROVE IsSq(iq) /\ iq # <<>>
<1>1. /\ IsSq(iq) /\ IsSq(wire)
      /\ Len(iq) = NT(wire, "imp") + 1
  BY DEF HI, HT, Starting, ImportStart
<1>2. NT(wire, "imp") \in Nat BY <1>1, TagFinite
<1>. QED BY <1>1, <1>2, EmptySq

LEMMA FlushTransfers ==
  ASSUME HI, QueueAllocation, FlushImp
  PROVE QueueAllocation'
<1>1. /\ imp # <<>> /\ imp' = Tail(imp)
      /\ iq' = Append(iq, ImpRow(Head(imp)))
      /\ UNCHANGED <<ws, pc, sid, v, dpc, dlab, drid, chead>>
  BY DEF FlushImp, Write, dlocals
<1>2. IsSq(imp) /\ IsSq(iq) BY DEF HI, HP, HT
<1>3. Allocation' = Allocation BY <1>1 DEF Allocation, Written, WrittenOf, Reserved
<1>4. /\ DOMAIN imp = 1 .. Len(imp)
      /\ Len(imp) \in Nat \ {0} /\ Head(imp) = imp[1]
      /\ DOMAIN imp' = 1 .. Len(imp)-1
      /\ \A j \in DOMAIN imp' : imp'[j] = imp[j+1]
  BY <1>1, <1>2, TailSq, SqLen
<1>5. ASSUME NEW j \in DOMAIN imp'
      PROVE <<imp'[j].id, imp'[j].ref[2]>> \in Allocation'
  <2>1. j+1 \in DOMAIN imp /\ imp'[j] = imp[j+1] BY <1>4
  <2>. QED BY <2>1, <1>3 DEF QueueAllocation, ProducerAllocated
<1>6. LET r == ImpRow(Head(imp))
      IN <<r.id, r.key>> \in Allocation'
  <2>1. 1 \in DOMAIN imp BY <1>4
  <2>2. <<Head(imp).id, Head(imp).ref[2]>> \in Allocation
    BY <2>1, <1>4 DEF QueueAllocation, ProducerAllocated
  <2>. QED BY <1>3, <2>2 DEF ImpRow, A!Row
<1>7. /\ IsSq(iq') /\ Len(iq') = Len(iq)+1
      /\ Len(iq) \in Nat /\ DOMAIN iq = 1 .. Len(iq)
      /\ DOMAIN iq' = 1 .. Len(iq)+1
      /\ iq'[Len(iq)+1] = ImpRow(Head(imp))
      /\ \A j \in DOMAIN iq : iq'[j] = iq[j]
  BY <1>1, <1>2, AppendSq, SqLen
<1>8. ASSUME NEW j \in DOMAIN iq'
      PROVE <<iq'[j].id, iq'[j].key>> \in Allocation'
  <2>1. j = Len(iq)+1 \/ j \in DOMAIN iq BY <1>7
  <2>. QED BY <2>1, <1>7, <1>6, <1>3 DEF QueueAllocation, AllocatedImports
<1>9. StartMatch'
  <2>1. ASSUME ImportStart' PROVE chead' = Head(iq') /\ drid' = chead'.id
    <3>1. ImportStart BY <2>1, <1>1 DEF ImportStart
    <3>2. IsSq(iq) /\ iq # <<>> BY <3>1, StartNonempty
    <3>3. IsSq(iq') /\ iq' # <<>> BY <1>7, EmptySq
    <3>4. 1 \in DOMAIN iq /\ Head(iq) = iq[1] /\ Head(iq') = iq'[1]
      BY <3>2, <3>3, SqLen, TailSq
    <3>. QED BY <1>1, <1>7, <3>1, <3>4 DEF QueueAllocation, StartMatch
  <2>. QED BY <2>1 DEF StartMatch
<1>. QED BY <1>5, <1>8, <1>9 DEF QueueAllocation, ProducerAllocated, AllocatedImports

LEMMA ClientImportQueue ==
  ASSUME CP, HI, QueueAllocation, ClientStep
  PROVE QueueAllocation'
<1>0. /\ UNCHANGED <<imp, ws, pc, sid, v, chead>>
      /\ \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
         \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
         \/ P2357 \/ P1237
  BY DEF ClientStep, callerV, joinV
<1>a. Allocation' = Allocation BY <1>0 DEF Allocation, Written, WrittenOf, Reserved
<1>p. ProducerAllocated' BY <1>a, <1>0 DEF QueueAllocation, ProducerAllocated
<1>1. CASE E3745 /\ dlab = "imp"
  <2>1. ImportStart /\ ~ImportStart' BY <1>1 DEF E3745, ImportStart
  <2>2. IsSq(iq) /\ iq # <<>> BY <2>1, StartNonempty
  <2>3. AllocatedImports' BY <2>1, <2>2, <1>1, ImportHeadTail DEF QueueAllocation, StartMatch
  <2>. QED BY <2>1, <2>3, <1>p DEF QueueAllocation, StartMatch
<1>2. CASE E3745 /\ dlab # "imp"
  <2>1. iq' = iq /\ ~ImportStart' BY <1>2 DEF E3745, ImportStart
  <2>. QED BY <2>1, <1>a, <1>p DEF QueueAllocation, StartMatch, AllocatedImports
<1>3. CASE D!WakeStep
  <2>1. UNCHANGED <<iq, dpc, dlab, drid>> BY <1>3, WakeStepKeep DEF CV
  <2>. QED BY <2>1, <1>a, <1>p, <1>0 DEF QueueAllocation, StartMatch, ImportStart, AllocatedImports
<1>4. CASE \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370
           \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821 \/ P2357 \/ P1237
  <2>1. HC BY DEF HI
  <2>2. iq' = iq /\ dpc' # "start"
    BY <1>4, <2>1, WakeRetStep, D1019Step, D1028Step, RetSteps, T325Step, P1344Step,
       P6542Step, P2672Step, P2695Step, FieldSteps, P1237Step
  <2>. QED BY <2>2, <1>a, <1>p DEF QueueAllocation, StartMatch, ImportStart, AllocatedImports
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4

LEMMA QueueAllocationInit == Init => QueueAllocation
BY DEF Init, QueueAllocation, ProducerAllocated, AllocatedImports, StartMatch, ImportStart

LEMMA QueueAllocationStep ==
  ASSUME CP, HI, Rank, QueueAllocation, [Next]_vars
  PROVE QueueAllocation'
<1>1. CASE CallerStep
  <2>1. UNCHANGED <<iq, dpc, dlab, drid, chead>>
    BY <1>1 DEF CallerStep, clientV, dlocals, joinV
  <2>2. ProducerAllocated' /\ Allocation \subseteq Allocation'
    BY <1>1, ProducerAppend DEF QueueAllocation
  <2>. QED BY <2>1, <2>2 DEF QueueAllocation, AllocatedImports, StartMatch, ImportStart
<1>2. CASE FlushImp BY <1>2, FlushTransfers
<1>3. CASE ClientStep BY <1>3, ClientImportQueue
<1>4. CASE BeginRow
  <2>1. UNCHANGED <<imp, iq, ws, pc, sid, v>> BY <1>4 DEF BeginRow, callerV
  <2>2. ImportStart' => chead' = Head(iq') /\ drid' = chead'.id
    BY <1>4, <2>1 DEF BeginRow, ImportStart
  <2>. QED BY <2>1, <2>2 DEF QueueAllocation, ProducerAllocated, AllocatedImports,
    StartMatch, Allocation, Written, WrittenOf, Reserved
<1>5. CASE Sched \/ BeginWalk \/ EndWalk \/ FlushReg \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<imp, iq, ws, pc, sid, v, dpc, dlab, drid, chead>>
    BY <1>5 DEF Sched, BeginWalk, Begin, EndWalk, FlushReg, Write, Finished,
      vars, callerV, clientV, dlocals, joinV
  <2>. QED BY <2>1 DEF QueueAllocation, ProducerAllocated, AllocatedImports,
    StartMatch, ImportStart, Allocation, Written, WrittenOf, Reserved
<1>6. CASE BeginRead \/ EndClient
  <2>1. /\ UNCHANGED <<imp, iq, ws, pc, sid, v>> /\ ~ImportStart'
    BY <1>6 DEF BeginRead, EndClient, callerV, ImportStart
  <2>. QED BY <2>1 DEF QueueAllocation, ProducerAllocated, AllocatedImports,
    StartMatch, Allocation, Written, WrittenOf, Reserved
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF Next, Producer, Client

THEOREM LiveQueueAllocation ==
  ASSUME CP PROVE Spec => []QueueAllocation
<1>1. Spec => [](HI /\ Rank) BY HSpec, LiveAllocation, PTL
<1>2. Init => QueueAllocation BY QueueAllocationInit
<1>3. HI /\ Rank /\ QueueAllocation /\ [Next]_vars => QueueAllocation' BY QueueAllocationStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec
====
