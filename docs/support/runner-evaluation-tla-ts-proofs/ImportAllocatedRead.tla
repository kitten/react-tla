---- MODULE ImportAllocatedRead ----
EXTENDS ImportQueueAllocation, ImportKeyRead, RootFieldWrite

Delivered(i) == E3745 /\ dlab = "imp" /\ drid = i

\* Keep both the installed key and the deferred wake payload tied to
\* the allocation for this chunk ID. No delivery filter is added to Next.
AllocatedKey(i) ==
  /\ cs[i] \in {"resolved", "init"} => <<i, D!KeyOf(i)>> \in Allocation
  /\ dpc = "wake" /\ drid = i => <<i, prow[1][2][2]>> \in Allocation

InstalledAllocation == \A i \in SymH : AllocatedKey(i)

LEMMA DeliveredPair ==
  ASSUME NEW i, HI, QueueAllocation, Delivered(i)
  PROVE <<i, Head(iq).key>> \in Allocation
<1>1. ImportStart BY DEF Delivered, E3745, ImportStart
<1>2. IsSq(iq) /\ iq # <<>> BY <1>1, StartNonempty
<1>3. 1 \in DOMAIN iq /\ Head(iq) = iq[1] BY <1>2, TailSq, SqLen
<1>4. i = Head(iq).id BY <1>1 DEF Delivered, QueueAllocation, StartMatch
<1>. QED BY <1>3, <1>4 DEF QueueAllocation, AllocatedImports

LEMMA AllocatedKeyUnique ==
  ASSUME NEW i, NEW k, AllocatedKey(i), Unique, <<i,k>> \in Allocation
  PROVE ImportKeyInv(i,k)
BY DEF AllocatedKey, Unique, ImportKeyInv

LEMMA AllocationKeyInput ==
  ASSUME NEW i, NEW k, HI, QueueAllocation, AllocatedKey(i),
         \A l : <<i,l>> \in Allocation => l = k
  PROVE ImportKeyInv(i,k) /\ ImportPrefix(i,k)
<1>1. ImportKeyInv(i,k) BY DEF AllocatedKey, ImportKeyInv
<1>2. Delivered(i) => <<i,Head(iq).key>> \in Allocation BY DeliveredPair
<1>. QED BY <1>1, <1>2 DEF Delivered, ImportPrefix

LEMMA AllocatedKeyStep ==
  ASSUME NEW i \in SymH, HI, RvVI, QueueAllocation, Unique, AllocatedKey(i),
         [Next]_vars, Allocation \subseteq Allocation'
  PROVE AllocatedKey(i)'
<1>1. ASSUME NEW k, \A l : <<i,l>> \in Allocation => l = k
      PROVE ImportKeyInv(i,k)'
  <2>1. ImportKeyInv(i,k) /\ ImportPrefix(i,k) BY <1>1, AllocationKeyInput
  <2>. QED BY <2>1, KeyStep
<1>2. CASE \E k : <<i,k>> \in Allocation
  <2>1. PICK k : <<i,k>> \in Allocation BY <1>2
  <2>2. \A l : <<i,l>> \in Allocation => l = k BY <2>1 DEF Unique
  <2>3. ImportKeyInv(i,k)' BY <2>2, <1>1
  <2>4. <<i,k>> \in Allocation' BY <2>1
  <2>. QED BY <2>3, <2>4 DEF AllocatedKey, ImportKeyInv
<1>3. CASE \A k : <<i,k>> \notin Allocation
  \* With no allocated pair, both the prior invariant and the delivery
  \* input are vacuous. The output cannot name two distinct texts.
  <2>1. \A l : <<i,l>> \in Allocation => l = "a" BY <1>3
  <2>2. \A l : <<i,l>> \in Allocation => l = "b" BY <1>3
  <2>3. ImportKeyInv(i,"a")' /\ ImportKeyInv(i,"b")' BY <2>1, <2>2, <1>1
  <2>. QED BY <2>3 DEF AllocatedKey, ImportKeyInv
<1>. QED BY <1>2, <1>3

THEOREM LiveInstalledAllocation ==
  ASSUME CP PROVE Spec => []InstalledAllocation
<1>1. Spec => [](HI /\ RvVI /\ QueueAllocation /\ Unique)
               /\ [](Allocation \subseteq Allocation')
  BY HSpec, RvSpec, LiveQueueAllocation, LiveAllocation, PTL
<1>2. Init => InstalledAllocation BY DEF Init, InstalledAllocation, AllocatedKey, SymH
<1>3. HI /\ RvVI /\ QueueAllocation /\ Unique /\ InstalledAllocation
       /\ [Next]_vars /\ Allocation \subseteq Allocation' => InstalledAllocation'
  BY AllocatedKeyStep DEF InstalledAllocation
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec

LEMMA ReadGuardStep ==
  ASSUME HI, RvVI, InitGuard, [Next]_vars
  PROVE InitGuard'
<1>1. CASE ClientStep /\ dpc \in (RvField \cup {"P6542","P1344"})
  BY <1>1, ParseGuardStep
<1>2. CASE ClientStep /\ dpc \notin (RvField \cup {"P6542","P1344"})
  <2>1. \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028
         \/ D!D1040 \/ D!T325 \/ D!T370 \/ P1237
    BY <1>2 DEF ClientStep, RvField, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1344
  <2>2. P1237 => after \in {"D1040","T370"}
    BY DEF P1237, HI, HC, ParseS
  <2>. QED BY <2>1, <2>2 DEF E3745, D!WakeStep, D!locals, WakeRet, dlocals,
    D!D1019, D!D1028, D!D1040, D!T325, D!T370, P1237, InitGuard
<1>3. CASE Producer \/ BeginRow \/ BeginRead \/ EndClient \/ Finished \/ UNCHANGED vars
  <2>1. dpc' = "P2821" => UNCHANGED <<dpc, prow, pi, cs>>
    BY <1>3 DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
      BeginRow, BeginRead, EndClient, Finished, vars, clientV, dlocals, dstate
  <2>. QED BY <2>1 DEF InitGuard, FieldId
<1>. QED BY <1>1, <1>2, <1>3 DEF Next, Client

THEOREM LiveReadGuard ==
  ASSUME CP PROVE Spec => []InitGuard
<1>1. Spec => [](HI /\ RvVI) BY HSpec, RvSpec, PTL
<1>2. Init => InitGuard BY DEF Init, InitGuard
<1>3. HI /\ RvVI /\ InitGuard /\ [Next]_vars => InitGuard' BY ReadGuardStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec

LEMMA FixedKeyWrite ==
  ASSUME NEW i \in SymH, NEW k, InitGuard, RvVI, InstalledAllocation, Unique,
         <<i,k>> \in Allocation, ClientStep, dpc = "P2821", FieldId = i
  PROVE /\ cval[i] = D!SymV(k)
        /\ pv' = [pv EXCEPT ![pi] = D!SymV(k)]
        /\ (pi \in DOMAIN pv => pv'[pi] = D!SymV(k))
<1>1. cs[i] = "init" BY DEF InitGuard
<1>2. D!KeyOf(i) = k BY <1>1, AllocatedKeyUnique DEF InstalledAllocation, ImportKeyInv
<1>3. cval[i] = D!SymV(k) BY <1>1, <1>2 DEF RvVI, RvSym, D!KeyOf
<1>4. pv' = [pv EXCEPT ![pi] = D!SymV(k)] BY <1>3, RvP2821 DEF FieldId
<1>. QED BY <1>3, <1>4

HasPair(i,k) == <<i,k>> \in Allocation

LEMMA LivePairPersistence ==
  ASSUME CP, NEW i, NEW k
  PROVE Spec => [](HasPair(i,k) => []HasPair(i,k))
<1>1. Spec => [](Allocation \subseteq Allocation') BY LiveAllocation, PTL
<1>2. HasPair(i,k) /\ Allocation \subseteq Allocation' => HasPair(i,k)'
  BY DEF HasPair
<1>3. (HasPair(i,k) /\ [](Allocation \subseteq Allocation')) => []HasPair(i,k)
  BY <1>2, PTL
<1>. QED BY <1>1, <1>3, PTL

\* An actual delivery fixes the key for future reads of its chunk,
\* including after the import head and wake payload have been consumed.
THEOREM LiveFixedKeyRead ==
  ASSUME CP, NEW i \in SymH, NEW k
  PROVE Spec => [](Delivered(i) /\ Head(iq).key = k =>
    [](<<i,k>> \in Allocation /\ ImportKeyInv(i,k) /\
       (ClientStep /\ dpc = "P2821" /\ FieldId = i =>
          /\ cval[i] = D!SymV(k)
          /\ pv' = [pv EXCEPT ![pi] = D!SymV(k)]
          /\ (pi \in DOMAIN pv => pv'[pi] = D!SymV(k)))))
<1>1. Spec => [](HI /\ QueueAllocation) BY HSpec, LiveQueueAllocation, PTL
<1>2. HI /\ QueueAllocation /\ Delivered(i) /\ Head(iq).key = k => <<i,k>> \in Allocation
  BY DeliveredPair
<1>3. Spec => [](Delivered(i) /\ Head(iq).key = k => <<i,k>> \in Allocation)
  BY <1>1, <1>2, PTL
<1>4. Spec => [](Unique /\ InstalledAllocation /\ InitGuard /\ RvVI)
  BY LiveAllocation, LiveInstalledAllocation, LiveReadGuard, RvSpec, PTL
<1>5. InstalledAllocation /\ Unique /\ <<i,k>> \in Allocation => ImportKeyInv(i,k)
  BY AllocatedKeyUnique DEF InstalledAllocation
<1>6. InitGuard /\ RvVI /\ InstalledAllocation /\ Unique /\ <<i,k>> \in Allocation
        /\ ClientStep /\ dpc = "P2821" /\ FieldId = i =>
          /\ cval[i] = D!SymV(k)
          /\ pv' = [pv EXCEPT ![pi] = D!SymV(k)]
          /\ (pi \in DOMAIN pv => pv'[pi] = D!SymV(k))
  BY FixedKeyWrite
<1>7. Spec => [](<<i,k>> \in Allocation =>
        /\ ImportKeyInv(i,k)
        /\ (ClientStep /\ dpc = "P2821" /\ FieldId = i =>
          /\ cval[i] = D!SymV(k)
          /\ pv' = [pv EXCEPT ![pi] = D!SymV(k)]
          /\ (pi \in DOMAIN pv => pv'[pi] = D!SymV(k))))
  BY <1>4, <1>5, <1>6, PTL
<1>8. Spec => [](<<i,k>> \in Allocation => [](<<i,k>> \in Allocation))
  BY LivePairPersistence DEF HasPair
<1>. QED BY <1>3, <1>7, <1>8, PTL
====
