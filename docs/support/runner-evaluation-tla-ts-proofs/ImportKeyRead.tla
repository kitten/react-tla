---- MODULE ImportKeyRead ----
EXTENDS ReleaseValueRun

\* For a fixed symbol ID, constrain only deliveries to that ID, not the
\* key stored in the client's chunk or the order of any other deliveries.
\* Applies to a finite prefix by stopping and stuttering at the read.
\* WireAlign!ImpJKey equates the written text and the queued key.
\* At E3745, the start clause of WireAlign!ImportSnapshot identifies
\* Head(iq) with the head selected by BeginRow, even after appends.
ImportPrefix(i, k) ==
  E3745 /\ dlab = "imp" /\ drid = i => Head(iq).key = k

ImportKeyInv(i, k) ==
  /\ cs[i] \in {"resolved", "init"} => D!KeyOf(i) = k
  \* WakeRet may install the symbol only after the queue head is gone.
  /\ dpc = "wake" /\ drid = i => prow[1][2][2] = k

LEMMA KeyFrame ==
  ASSUME NEW i, NEW k, ImportKeyInv(i,k),
         UNCHANGED <<cs[i], crow[i], cval[i]>>,
         dpc' = "wake" /\ drid' = i => dpc = "wake" /\ drid = i /\ prow' = prow
  PROVE ImportKeyInv(i,k)'
BY DEF ImportKeyInv, D!KeyOf

LEMMA KeyEntry ==
  ASSUME NEW i \in SymH, NEW k, HI, RvVI, E3745, ImportPrefix(i,k),
         ImportKeyInv(i,k)
  PROVE ImportKeyInv(i,k)'
<1>1. /\ i \in D!Ids /\ DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids
      /\ drid' = drid /\ (drid = i => dlab = "imp")
  BY DEF SymH, HI, HC, RvVI, RvDom, E3745, dlocals
<1>2. CASE drid = i
  <2>1. RowH[1][2][2] = k
    BY <1>2, <1>1 DEF ImportPrefix, RowH, D!SymRowJ, D!SDef
  <2>2. CASE cs[i] = "none"
    BY <2>2, <2>1, <1>1, <1>2 DEF E3745, ImportKeyInv, D!KeyOf
  <2>3. CASE cs[i] # "none"
    BY <2>3, <2>1, <1>1, <1>2 DEF E3745, ImportKeyInv, D!KeyOf
  <2>. QED BY <2>2, <2>3
<1>3. CASE drid # i
  <2>1. UNCHANGED <<cs[i], crow[i], cval[i]>> BY <1>3, <1>1 DEF E3745
  <2>. QED BY <2>1, <1>3, <1>1, KeyFrame
<1>. QED BY <1>2, <1>3

LEMMA KeyWake ==
  ASSUME NEW i \in SymH, NEW k, RvVI, ClientStep, dpc = "wake",
         ImportKeyInv(i,k)
  PROVE ImportKeyInv(i,k)'
<1>1. CASE rpc # "done"
  <2>1. D!WakeStep BY <1>1, RvBy
  <2>. QED BY <2>1, KeyFrame DEF D!WakeStep, D!client, D!locals
<1>2. CASE rpc = "done"
  <2>1. WakeRet BY <1>2, RvBy
  <2>2. dpc' = "ret" /\ drid' = drid BY <2>1 DEF WakeRet, dlocals
  <2>3. CASE drid = i
    <3>1. D!KeyOf(drid)' = prow[1][2][2] BY <1>2, RvRet DEF RvC
    <3>. QED BY <3>1, <2>3, <2>2 DEF ImportKeyInv
  <2>4. CASE drid # i
    <3>1. i \in D!Ids /\ i # Root /\ DOMAIN crow = D!Ids
      BY DEF SymH, RvVI, RvDom
    <3>2. UNCHANGED <<cs[i], crow[i], cval[i]>>
      BY <3>1, <2>1, <2>4 DEF WakeRet, WakeRel
    <3>. QED BY <3>2, <2>2, KeyFrame
  <2>. QED BY <2>3, <2>4
<1>. QED BY <1>1, <1>2

LEMMA KeyOther ==
  ASSUME NEW i \in SymH, NEW k, HI, RvVI, ClientStep,
         ~E3745, dpc # "wake", dpc # "P2695", ImportKeyInv(i,k)
  PROVE ImportKeyInv(i,k)'
<1>0. i \in D!Ids /\ i # Root /\ DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids
      /\ (dpc \in {"P1344", "P1237"} => own = Root)
      /\ (dpc = "D1028" => drid = Root)
      /\ (dpc = "start" /\ dlab # "imp" => drid = Root)
  BY DEF HI, HC, ParseS, RvVI, RvDom, SymH
<1>1. \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T325 \/ D!T370
       \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2821 \/ P2357 \/ P1237
  BY DEF ClientStep, D!WakeStep, WakeRet, D!P2695
<1>2. CASE D!P6542 \/ D!P2672
  <2>1. /\ UNCHANGED <<crow, cval>>
        /\ cs'[i] \in {"resolved", "init"} => cs'[i] = cs[i]
        /\ dpc' # "wake"
    BY <1>2, <1>0 DEF D!P6542, D!P2672
  <2>. QED BY <2>1 DEF ImportKeyInv, D!KeyOf
<1>3. CASE D!D1028
  <2>1. dpc = "D1028" /\ dpc' \in {"P1344", "ret"} BY <1>3, D1028Step DEF HI
  <2>2. drid = Root BY <2>1, <1>0
  <2>3. UNCHANGED <<cs[i], crow[i], cval[i]>> BY <1>3, <2>2, <1>0 DEF D!D1028
  <2>. QED BY <2>1, <2>3, KeyFrame
<1>4. CASE D!T325
  <2>1. drid = Root BY <1>4, <1>0 DEF D!T325
  <2>2. UNCHANGED <<cs[i], crow[i], cval[i]>> /\ dpc' # "wake"
    BY <1>4, <2>1, <1>0 DEF D!T325
  <2>. QED BY <2>2, KeyFrame
<1>5. CASE P1344
  <2>1. UNCHANGED <<cs[i], crow[i], cval[i]>> /\ dpc' # "wake"
    BY <1>5, <1>0 DEF P1344
  <2>. QED BY <2>1, KeyFrame
<1>6. CASE P1237
  <2>1. after \in {"D1040", "T370"} BY <1>6 DEF P1237, HI, HC, ParseS
  <2>2. UNCHANGED <<cs[i], crow[i], cval[i]>> /\ dpc' # "wake"
    BY <1>6, <2>1, <1>0 DEF P1237, RvVI, RvDom
  <2>. QED BY <2>2, KeyFrame
<1>7. CASE D!D1019 \/ D!D1040 \/ D!T370 \/ D!P2821 \/ P2357
  <2>1. UNCHANGED <<cs, crow, cval>> /\ dpc' # "wake"
    BY <1>7 DEF D!D1019, D!D1040, D!T370, D!P2821, P2357, D!client
  <2>. QED BY <2>1, KeyFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7

LEMMA KeyStep ==
  ASSUME NEW i \in SymH, NEW k, HI, RvVI, [Next]_vars,
         ImportPrefix(i,k), ImportKeyInv(i,k)
  PROVE ImportKeyInv(i,k)'
<1>1. CASE Producer \/ BeginRow \/ BeginRead \/ EndClient \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<cs, crow, cval>>
    BY <1>1 DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
      BeginRow, BeginRead, EndClient, Finished, vars, clientV, dstate
  <2>2. dpc' = "wake" => UNCHANGED <<dpc, drid, prow>>
    BY <1>1 DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
      BeginRow, BeginRead, EndClient, Finished, vars, clientV, dlocals
  <2>. QED BY <2>1, <2>2, KeyFrame
<1>2. CASE ClientStep
  <2>1. CASE E3745 BY <2>1, KeyEntry
  <2>2. CASE dpc = "wake" BY <2>2, <1>2, KeyWake
  <2>3. CASE dpc = "P2695"
    <3>1. D!P2695 /\ i \in D!Ids BY <1>2, <2>3, RvBy DEF SymH
    <3>2. dpc' # "wake" /\ (cs'[i] \in {"resolved", "init"} => cs[i] \in {"resolved", "init"})
      BY <3>1 DEF D!P2695, RvVI, RvRow, RvDom
    <3>3. cs[i] \in {"resolved", "init"} => D!KeyOf(i)' = D!KeyOf(i)
      BY <1>2, <2>3, <3>1, RvKeyP2695
    <3>. QED BY <3>2, <3>3 DEF ImportKeyInv
  <2>4. CASE ~E3745 /\ dpc \notin {"wake","P2695"} BY <2>4, <1>2, KeyOther
  <2>. QED BY <2>1, <2>2, <2>3, <2>4
<1>. QED BY <1>1, <1>2 DEF Next, Client

THEOREM ImportKeySpec ==
  ASSUME CP, NEW i \in SymH, NEW k
  PROVE Spec /\ []ImportPrefix(i,k) => []ImportKeyInv(i,k)
<1>1. Init => ImportKeyInv(i,k) BY DEF Init, ImportKeyInv, SymH
<1>2. Spec => [](HI /\ RvVI) BY HSpec, RvSpec, PTL
<1>3. ImportKeyInv(i,k) /\ HI /\ RvVI /\ [Next]_vars /\ ImportPrefix(i,k)
      => ImportKeyInv(i,k)' BY KeyStep
<1>. QED BY <1>1, <1>2, <1>3, PTL DEF Spec
====
