---- MODULE ReleaseValueRun ----
EXTENDS IdpRootAccount, ReleaseValue

\* RvVI holds throughout every live H run under CP. The step uses the run
\* invariants HI (IdpClient) and RA (RootAccount), which hold under CP.


THEOREM RvInit == Init => RvVI
<1>. SUFFICES ASSUME Init PROVE RvVI OBVIOUS
<1>1. /\ cs = [i \in D!Ids |-> "none"] /\ hval = [i \in D!Ids |-> "obj"] /\ dpc = "idle"
      /\ crow = [i \in D!Ids |-> <<>>] /\ cval = [i \in D!Ids |-> D!None]
      /\ wost = [h \in D!Ids |-> "blocked"] /\ woval = [h \in D!Ids |-> "null"] /\ pv = NoneV
  BY DEF Init
<1>2. Root \in D!Ids BY DEF Root, D!Root, D!Ids
<1>3. RvDom BY <1>1 DEF RvDom, NoneV
<1>4. RvSym BY <1>1 DEF RvSym, SymH
<1>5. RvHv BY <1>1, <1>2 DEF RvHv, RvPs
<1>6. RvOwn /\ RvRow /\ RvFill BY <1>1 DEF RvOwn, RvRow, RvFill, RvPs, RvField
<1>. QED BY <1>3, <1>4, <1>5, <1>6 DEF RvVI

---- \* Part frames

RvV == <<dpc, cs, crow, cval, hval, wost, woval, pv, pi, prow, hcur, drid, wl, ri, rpc, wfill>>

LEMMA RvFrame == RvVI /\ UNCHANGED RvV => RvVI'
BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow, RvV, RvFill, RvPs, RvField

LEMMA KDom == RvDom /\ UNCHANGED <<cs, crow, cval, hval, wost, woval, pv>> => RvDom'
BY DEF RvDom
LEMMA KSym == RvSym /\ UNCHANGED <<cs, cval>> => RvSym'
BY DEF RvSym
LEMMA KHv == RvHv /\ UNCHANGED <<hval, hcur>> /\ (dpc \in RvPs) = (dpc' \in RvPs) => RvHv'
BY DEF RvHv
LEMMA KOut == dpc' \notin RvPs /\ dpc' # "wake" => RvOwn' /\ RvRow' /\ RvFill'
BY DEF RvOwn, RvRow, RvFill, RvPs, RvField
LEMMA Pack == RvDom' /\ RvSym' /\ RvHv' /\ RvOwn' /\ RvRow' /\ RvFill' => RvVI'
BY DEF RvVI
LEMMA Unpack == RvVI => RvDom /\ RvSym /\ RvHv /\ RvOwn /\ RvRow /\ RvFill
BY DEF RvVI

LEMMA RvProducer == Producer => UNCHANGED RvV
BY ProducerFrame DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
                     clientV, dstate, dlocals, dwake, RvV, RV

LEMMA Ids == Root \in D!Ids /\ Root \notin SymH /\ SymH \subseteq D!Ids
BY DEF Root, D!Root, D!Ids, SymH

---- \* The wake statements

LEMMA RvWake ==
  ASSUME RvVI, RA, D!WakeStep, dpc = "wake"
  PROVE  RvVI'
<1>0. /\ WakeInv /\ IsList(refs[drid]) /\ drid \in SymH
      /\ UNCHANGED <<dpc, cs, crow, cval, pv, pi, prow, hcur, drid>>
  <2>1. WakeInv BY DEF RA
  <2>2. drid \in SymH BY Unpack DEF RvOwn
  <2>3. drid \in D!Ids BY <2>2, Ids
  <2>4. IsList(refs[drid]) BY <2>3 DEF RA
  <2>. QED BY <2>1, <2>2, <2>4 DEF D!WakeStep, dlocals, D!locals, D!client
<1>a. wl = refs[drid] /\ DOMAIN wl = 1 .. Len(wl) /\ Len(wl) \in Nat BY <1>0, ListLen DEF WakeInv
<1>b. rpc \in {"L2215", "L2226", "L2273", "L2045", "L2016"} => ri \in 1 .. Len(wl) BY <1>0 DEF WakeInv
<1>c. rpc = "L729" => ri \in 1 .. Len(wl) + 1 BY <1>0 DEF WakeInv
<1>d. ri \in Int BY <1>0 DEF WakeInv
<1>e. /\ DOMAIN wfill = DOMAIN wl /\ \A j \in DOMAIN wl : j < ri => wfill[j] = D!R!Sym
      /\ rpc \in {"L2226", "L2273", "L2045", "L2016"} => wfill[ri] = D!R!Sym
  BY Unpack DEF RvFill
<1>h. hval[Root] = "obj" /\ DOMAIN hval = D!Ids /\ Root \in D!Ids
  BY Unpack, Ids DEF RvHv, RvDom, RvPs
<1>f. dpc' = "wake" /\ dpc' \notin RvPs BY <1>0 DEF RvPs
<1>s. RvSym' /\ RvRow'
  <2>1. RvSym' BY <1>0, Unpack, KSym
  <2>2. RvRow' BY <1>f DEF RvRow, RvPs, RvField
  <2>. QED BY <2>1, <2>2
\* Each wake statement: its fill, owner and hval facts.
<1>w. /\ DOMAIN hval' = D!Ids /\ hval'[Root] = "obj"
      /\ DOMAIN wost' = D!Ids /\ DOMAIN woval' = D!Ids
      /\ (wost'[Root] = "init" => woval'[Root] = D!R!Obj)
      /\ RvFill'
  <2>o. wost[Root] = "init" => woval[Root] = D!R!Obj BY Unpack DEF RvOwn
  <2>d. DOMAIN wost = D!Ids /\ DOMAIN woval = D!Ids BY Unpack DEF RvDom
  <2>1. CASE D!R!L1019 \/ D!R!L1028 \/ D!R!L1034 \/ D!R!L729 \/ D!R!L2226 \/ D!R!L2273
    <3>1. UNCHANGED <<wl, ri, wfill, wost, woval>> BY <2>1 DEF D!R!L1019, D!R!L1028, D!R!L1034,
            D!R!L729, D!R!L2226, D!R!L2273, D!R!Fixed, D!R!Own
    <3>2. hval'[Root] = "obj" /\ DOMAIN hval' = D!Ids
      <4>1. CASE D!R!L2226
        <5>1. hval' = IF wl[ri].e /\ hval[wl[ri].h] = D!R!Null
                      THEN [hval EXCEPT ![wl[ri].h] = D!R!Sym] ELSE hval
          BY <4>1 DEF D!R!L2226, D!R!Item
        <5>. QED BY <5>1, <1>h DEF D!R!Null
      <4>2. CASE ~D!R!L2226
        <5>1. hval' = hval BY <2>1, <4>2 DEF D!R!L1019, D!R!L1028, D!R!L1034, D!R!L729, D!R!L2273,
                                              D!R!Own
        <5>. QED BY <5>1, <1>h
      <4>. QED BY <4>1, <4>2
    <3>3. rpc' \in {"L2226", "L2273", "L2045", "L2016"} => rpc \in {"L2226", "L2273"}
      BY <2>1 DEF D!R!L1019, D!R!L1028, D!R!L1034, D!R!L729, D!R!L2226, D!R!L2273
    <3>4. rpc' = "done" => Len(wl) = 0 \/ ri > Len(wl)
      BY <2>1, <1>a, <1>c, <1>d DEF D!R!L1019, D!R!L1028, D!R!L1034, D!R!L729, D!R!L2226, D!R!L2273
    <3>5. rpc' = "done" => \A j \in DOMAIN wl : wfill[j] = D!R!Sym BY <3>4, <1>d, <1>a, <1>e
    <3>6. RvFill' BY <3>1, <3>3, <3>5, <1>e DEF RvFill
    <3>. QED BY <3>1, <3>2, <3>6, <2>o, <2>d
  <2>2. CASE D!R!L1040
    <3>1. UNCHANGED <<wl, wfill, wost, woval, hval>> /\ ri' = 1 /\ rpc' = "L729"
      BY <2>2 DEF D!R!L1040, D!R!Fixed, D!R!Own
    <3>2. RvFill' BY <3>1, <1>a, <1>e DEF RvFill
    <3>. QED BY <3>1, <3>2, <2>o, <2>d, <1>h
  <2>3. CASE D!R!L2215
    <3>1. /\ UNCHANGED <<wl, ri, wost, woval, hval>> /\ rpc' = "L2226" /\ rpc = "L2215"
          /\ wfill' = [wfill EXCEPT ![ri] = D!R!Sym]
      BY <2>3 DEF D!R!L2215, D!R!Fixed, D!R!Own, D!R!Item
    <3>2. ri \in DOMAIN wfill BY <3>1, <1>b, <1>a, <1>e
    <3>3. RvFill' BY <3>1, <3>2, <1>e DEF RvFill
    <3>. QED BY <3>1, <3>3, <2>o, <2>d, <1>h
  <2>4. CASE D!R!L2045
    <3>1. UNCHANGED <<wl, wfill, wost, woval, hval>> /\ rpc = "L2045"
      BY <2>4 DEF D!R!L2045, D!R!Fixed, D!R!Own
    <3>2. wfill[ri] = D!R!Sym /\ ri \in 1 .. Len(wl) BY <3>1, <1>b, <1>e
    <3>3. \/ rpc' = "L2016" /\ ri' = ri
          \/ rpc' = "L729" /\ ri' = ri + 1
      BY <2>4 DEF D!R!L2045
    <3>4. RvFill' BY <3>1, <3>2, <3>3, <1>a, <1>e DEF RvFill
    <3>. QED BY <3>1, <3>4, <2>o, <2>d, <1>h
  <2>5. CASE D!R!L2016
    <3>1. /\ UNCHANGED <<wl, wfill, hval>> /\ rpc = "L2016" /\ rpc' = "L729" /\ ri' = ri + 1
          /\ wost' = [wost EXCEPT ![wl[ri].h] = "init"]
          /\ woval' = [woval EXCEPT ![wl[ri].h] = hval[wl[ri].h]]
      BY <2>5 DEF D!R!L2016, D!R!Fixed, D!R!Item
    <3>2. wfill[ri] = D!R!Sym /\ ri \in 1 .. Len(wl) BY <3>1, <1>b, <1>e
    <3>3. RvFill' BY <3>1, <3>2, <1>a, <1>e DEF RvFill
    <3>4. DOMAIN wost' = D!Ids /\ DOMAIN woval' = D!Ids BY <3>1, <2>d
    <3>5. wost'[Root] = "init" => woval'[Root] = D!R!Obj
      <4>1. CASE wl[ri].h = Root BY <4>1, <3>1, <1>h, <2>d DEF D!R!Obj
      <4>2. CASE wl[ri].h # Root BY <4>2, <3>1, <1>h, <2>o, <2>d
      <4>. QED BY <4>1, <4>2
    <3>. QED BY <3>1, <3>3, <3>4, <3>5, <1>h
  <2>. QED BY <2>1, <2>2, <2>3, <2>4, <2>5 DEF D!WakeStep
<1>1. RvDom'
  <2>1. RvDom BY Unpack
  <2>. QED BY <2>1, <1>0, <1>w DEF RvDom
<1>2. RvHv' BY <1>w, <1>f DEF RvHv
<1>3. RvOwn' BY <1>w, <1>0 DEF RvOwn
<1>. QED BY <1>1, <1>2, <1>3, <1>s, <1>w, Pack

---- \* The parse statements

LEMMA RvParse ==
  ASSUME RvVI, HI, ClientStep, dpc \in {"P1344"} \cup RvPs
  PROVE  RvVI'
<1>0. /\ RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"}
      /\ (dpc # "P1344" => pi \in Nat \ {0})
      /\ (dpc \in {"P2672", "P2695", "P2821", "P2357"} => pi \in DOMAIN prow)
      /\ (dpc = "P2695" => cs[prow[pi][2][2]] # "none")
      /\ cs \in [D!Ids -> CSV] /\ \A i \in SymH : cs[i] # "blocked"
  BY DEF HI, HC, ParseS, RvPs
<1>r. /\ prow \in Seq(Range(prow)) /\ \A k \in DOMAIN prow : GoodRef(prow[k][2])
  BY <1>0 DEF RowGood, IsSq
<1>l. DOMAIN prow = 1 .. Len(prow) /\ Len(prow) \in Nat BY <1>r
<1>g. \A k \in DOMAIN prow : prow[k][2][1] = "$" /\ prow[k][2][2] \in SymH
  BY <1>r DEF GoodRef
<1>u. RvDom /\ RvSym /\ RvHv /\ RvOwn /\ RvRow /\ RvFill BY Unpack
<1>1. CASE dpc = "P1344"
  <2>1. P1344 BY <1>1, RvBy
  <2>2. /\ cs' = [cs EXCEPT ![Root] = "blocked"] /\ crow' = [crow EXCEPT ![Root] = <<>>]
        /\ pv' = NoneV /\ pi' = 1 /\ dpc' = "P6542" /\ hcur' = FALSE
        /\ UNCHANGED <<cval, hval, prow, drid, wl, ri, rpc, wfill, wost, woval>>
    BY <2>1, <1>0 DEF P1344, dwake
  <2>3. hval[Root] = "obj" BY <1>1, <1>u DEF RvHv, RvPs
  <2>4. RvDom' BY <2>2, <1>u DEF RvDom, NoneV
  <2>5. RvSym' BY <2>2, <1>u, Ids DEF RvSym, RvDom
  <2>6. RvHv' BY <2>2, <2>3 DEF RvHv, RvPs
  <2>7. RvRow'
    <3>1. ~(1 > Len(prow)) => prow[1][2][1] = "$" BY <1>l, <1>g
    <3>. QED BY <2>2, <3>1 DEF RvRow, RvPs, RvField
  <2>8. RvOwn' /\ RvFill' BY <2>2 DEF RvOwn, RvFill
  <2>. QED BY <2>4, <2>5, <2>6, <2>7, <2>8, Pack
<1>2. CASE dpc = "P6542"
  <2>1. D!P6542 BY <1>2, RvBy
  <2>2. /\ UNCHANGED <<crow, cval, hval, prow, hcur, drid, wl, ri, rpc, wfill, wost, woval>>
        /\ dpc' \in {"P1237", "P2672", "P6542"}
    BY <2>1 DEF D!P6542, D!locals, D!wake
  <2>p. pi \in Nat \ {0} /\ (hval[Root] = "obj" \/ hcur) BY <1>2, <1>u DEF RvRow, RvHv, RvPs
  <2>3. CASE pi > Len(prow)
    <3>1. UNCHANGED <<cs, pv, pi>> /\ dpc' = "P1237" BY <2>1, <2>3 DEF D!P6542
    <3>2. RvDom' /\ RvSym' BY <3>1, <2>2, <1>u, KDom, KSym
    <3>3. RvHv' BY <3>1, <2>2, <2>p DEF RvHv, RvPs
    <3>4. RvRow' /\ RvOwn' /\ RvFill' BY <3>1, <2>p DEF RvRow, RvOwn, RvFill, RvPs, RvField
    <3>. QED BY <3>2, <3>3, <3>4, Pack
  <2>4. CASE ~(pi > Len(prow))
    <3>0. pi \in DOMAIN prow BY <1>l, <2>4, <2>p
    <3>1. UNCHANGED <<cs, pv, pi>> /\ dpc' = "P2672" BY <2>1, <2>4, <3>0, <1>g DEF D!P6542
    <3>2. RvDom' /\ RvSym' BY <3>1, <2>2, <1>u, KDom, KSym
    <3>3. RvHv' BY <3>1, <2>2, <2>p DEF RvHv, RvPs
    <3>4. prow[pi][2][2] \in SymH BY <3>0, <1>g
    <3>5. RvRow' /\ RvOwn' /\ RvFill' BY <3>1, <3>4, <2>2, <2>p DEF RvRow, RvOwn, RvFill, RvPs, RvField
    <3>. QED BY <3>2, <3>3, <3>5, Pack
  <2>. QED BY <2>3, <2>4
<1>3. CASE dpc = "P2672"
  <2>1. D!P2672 BY <1>3, RvBy
  <2>2. /\ UNCHANGED <<crow, cval, hval, pv, pi, prow, hcur, drid, wl, ri, rpc, wfill, wost, woval>>
        /\ dpc' = "P2695"
        /\ cs' = [cs EXCEPT ![prow[pi][2][2]] = IF @ = "none" THEN "pending" ELSE @]
    BY <2>1 DEF D!P2672, D!locals, D!wake
  <2>3. pi \in DOMAIN prow /\ prow[pi][2][2] \in SymH /\ pi \in Nat \ {0} BY <1>3, <1>0, <1>g
  <2>4. cs'[prow[pi][2][2]] \in {"resolved", "init", "pending"}
    BY <2>2, <2>3, <1>0, Ids DEF CSV
  <2>5. \A i \in SymH : cs'[i] = "init" => cs[i] = "init" BY <2>2, <1>0, Ids
  <2>6. RvDom' BY <2>2, <1>0, <1>u DEF RvDom
  <2>7. RvSym' BY <2>2, <2>5, <1>u DEF RvSym
  <2>8. RvHv' BY <2>2, <1>3, <1>u DEF RvHv, RvPs
  <2>9. RvRow' /\ RvOwn' /\ RvFill' BY <2>2, <2>3, <2>4 DEF RvRow, RvOwn, RvFill, RvPs, RvField
  <2>. QED BY <2>6, <2>7, <2>8, <2>9, Pack
<1>4. CASE dpc = "P2695"
  <2>1. D!P2695 BY <1>4, RvBy
  <2>x. /\ pi \in DOMAIN prow /\ prow[pi][2][2] \in SymH /\ prow[pi][2][2] \in D!Ids
        /\ pi \in Nat \ {0}
        /\ cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}
        /\ DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids /\ DOMAIN cval = D!Ids
    BY <1>4, <1>0, <1>g, <1>u, Ids DEF RvRow, RvDom, RvPs, RvField
  <2>2. /\ UNCHANGED <<hval, pv, pi, prow, hcur, drid, wl, ri, rpc, wfill, wost, woval>>
        /\ dpc' \in {"P2821", "P2357"}
    BY <2>1, <2>x DEF D!P2695, D!locals, D!wake
  <2>3. DOMAIN cs' = D!Ids /\ DOMAIN crow' = D!Ids /\ DOMAIN cval' = D!Ids
    BY <2>1, <2>x DEF D!P2695
  <2>4. RvSym'
    <3>. SUFFICES ASSUME NEW i \in SymH, cs'[i] = "init" PROVE cval'[i] = D!SymV(cval'[i].c)
      BY DEF RvSym
    <3>1. CASE i = prow[pi][2][2] /\ cs[i] = "resolved"
      BY <3>1, <2>1, <2>x DEF D!P2695, D!SymV
    <3>2. CASE ~(i = prow[pi][2][2] /\ cs[i] = "resolved")
      <4>1. cs'[i] = cs[i] /\ cval'[i] = cval[i] BY <3>2, <2>1, <2>x, Ids DEF D!P2695
      <4>. QED BY <4>1, <1>u DEF RvSym
    <3>. QED BY <3>1, <3>2
  <2>5. RvDom' BY <2>2, <2>3, <1>u DEF RvDom
  <2>6. RvHv' BY <2>2, <1>4, <1>u DEF RvHv, RvPs
  <2>7. RvRow' /\ RvOwn' /\ RvFill' BY <2>2, <2>x DEF RvRow, RvOwn, RvFill, RvPs, RvField
  <2>. QED BY <2>4, <2>5, <2>6, <2>7, Pack
<1>5. CASE dpc = "P2821"
  <2>1. /\ pv' = [pv EXCEPT ![pi] = cval[prow[pi][2][2]]] /\ pi' = pi + 1 /\ dpc' = "P6542"
    BY <1>5, RvP2821
  <2>2. UNCHANGED <<cs, crow, cval, hval, prow, hcur, drid, wl, ri, rpc, wfill, wost, woval>>
    BY <1>5, RvBy DEF D!P2821, D!client, D!wake
  <2>3. pi \in DOMAIN prow /\ pi \in Nat \ {0} BY <1>5, <1>0
  <2>4. ~(pi' > Len(prow)) => prow[pi'][2][1] = "$" BY <1>l, <2>1, <2>2, <2>3, <1>g
  <2>5. RvDom' BY <2>1, <2>2, <1>u DEF RvDom
  <2>6. RvSym' BY <2>2, <1>u, KSym
  <2>7. RvHv' BY <2>1, <2>2, <1>5, <1>u DEF RvHv, RvPs
  <2>8. RvRow' /\ RvOwn' /\ RvFill' BY <2>1, <2>2, <2>3, <2>4 DEF RvRow, RvOwn, RvFill, RvPs, RvField
  <2>. QED BY <2>5, <2>6, <2>7, <2>8, Pack
<1>6. CASE dpc = "P2357"
  <2>1. P2357 BY <1>6, RvBy
  <2>2. /\ pv' = [pv EXCEPT ![pi] = D!NullV] /\ pi' = pi + 1 /\ dpc' = "P6542" /\ hcur'
        /\ UNCHANGED <<cs, crow, cval, prow, drid, wl, ri, rpc, wfill, wost, woval>>
        /\ hval' = [hval EXCEPT ![own] = IF hcur THEN @ ELSE "null"]
    BY <2>1 DEF P2357, dwake
  <2>3. pi \in DOMAIN prow /\ pi \in Nat \ {0} BY <1>6, <1>0
  <2>4. ~(pi' > Len(prow)) => prow[pi'][2][1] = "$" BY <1>l, <2>2, <2>3, <1>g
  <2>5. RvDom' BY <2>2, <1>u DEF RvDom
  <2>6. RvSym' BY <2>2, <1>u, KSym
  <2>7. RvHv' BY <2>2 DEF RvHv, RvPs
  <2>8. RvRow' /\ RvOwn' /\ RvFill' BY <2>2, <2>3, <2>4 DEF RvRow, RvOwn, RvFill, RvPs, RvField
  <2>. QED BY <2>5, <2>6, <2>7, <2>8, Pack
<1>7. CASE dpc = "P1237"
  <2>1. P1237 BY <1>7, RvBy
  <2>2. /\ UNCHANGED <<crow, pv, pi, prow, hcur, drid, wl, ri, rpc, wfill, wost, woval>>
        /\ dpc' = after
        /\ hval' = IF hcur THEN [hval EXCEPT ![own] = "obj"] ELSE hval
        /\ cs' = IF hcur /\ hdeps[own] > 0 THEN cs ELSE [cs EXCEPT ![own] = "init"]
        /\ cval' = IF hcur /\ hdeps[own] > 0 THEN cval ELSE [cval EXCEPT ![own] = D!ObjV]
    BY <2>1 DEF P1237, dlocals, dwake
  <2>3. dpc' \notin RvPs /\ dpc' # "wake" BY <2>2, <1>0 DEF RvPs
  <2>4. hval[Root] = "obj" \/ hcur BY <1>7, <1>u DEF RvHv, RvPs
  <2>5. RvHv' BY <2>2, <2>3, <2>4, <1>0, <1>u, Ids DEF RvHv, RvDom
  <2>6. /\ DOMAIN cs' = D!Ids /\ DOMAIN cval' = D!Ids /\ DOMAIN hval' = D!Ids
        /\ \A i \in SymH : cs'[i] = cs[i] /\ cval'[i] = cval[i]
    BY <2>2, <1>0, <1>u, Ids DEF RvDom
  <2>7. RvDom' BY <2>2, <2>6, <1>u DEF RvDom
  <2>8. RvSym' BY <2>6, <1>u DEF RvSym
  <2>. QED BY <2>3, <2>5, <2>7, <2>8, KOut, Pack
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF RvPs

---- \* The other client statements

LEMMA RvOther ==
  ASSUME RvVI, RA, HI, ClientStep, dpc \notin {"P1344", "wake"} \cup RvPs
  PROVE  RvVI'
<1>0. /\ dpc \in {"start", "D1019", "D1028", "D1040", "T370"}
      /\ (dpc # "idle" => (dlab = "imp" /\ drid \in SymH) \/ (dlab \in {"reg", "read0"} /\ drid = Root))
  <2>1. dpc \in {"start", "wake", "P1344", "P1237", "D1019", "D1028", "D1040", "T370",
                 "P6542", "P2672", "P2695", "P2821", "P2357"}
    BY DEF ClientStep, E3745, D!WakeStep, WakeRet, D!D1019, D!D1028, D!D1040, D!T325, D!T370,
           P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>. QED BY <2>1 DEF RvPs, HI, HC
<1>u. RvDom /\ RvSym /\ RvHv /\ RvOwn /\ RvRow /\ RvFill BY Unpack
<1>h. hval[Root] = "obj" BY <1>u DEF RvHv
\* A step that leaves hval and hcur and ends outside the parse and the wake.
<1>k. ASSUME UNCHANGED <<hval, hcur>>, dpc' \notin RvPs, dpc' # "wake" PROVE RvHv' /\ RvOwn' /\ RvRow' /\ RvFill'
  BY <1>k, <1>h, KOut DEF RvHv
<1>1. CASE dpc = "start" /\ dlab \in {"imp", "reg"}
  <2>1. E3745 BY <1>1 DEF ClientStep, D!WakeStep, WakeRet, D!D1019, D!D1028, D!D1040, D!T325,
          D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>2. UNCHANGED <<cval, hval, pv, pi, hcur, drid>> BY <2>1 DEF E3745
  <2>3. drid \in D!Ids BY <1>0, <1>1, Ids
  <2>4. CASE cs[drid] = "none"
    <3>1. /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = RowH]
          /\ dpc' = "ret" /\ UNCHANGED <<wost, woval>>
      BY <2>1, <2>4 DEF E3745, dwake
    <3>2. RvDom' BY <3>1, <2>2, <1>u DEF RvDom
    <3>3. RvSym'
      <4>. SUFFICES ASSUME NEW i \in SymH, cs'[i] = "init" PROVE cval'[i] = D!SymV(cval'[i].c)
        BY DEF RvSym
      <4>1. i \in D!Ids /\ DOMAIN cs = D!Ids BY Ids, <1>u DEF RvDom
      <4>2. cs'[i] = IF i = drid THEN "resolved" ELSE cs[i] BY <3>1, <4>1, <2>3
      <4>3. cs[i] = "init" BY <4>2
      <4>. QED BY <4>3, <2>2, <1>u DEF RvSym
    <3>4. RvHv' /\ RvOwn' /\ RvRow' /\ RvFill' BY <3>1, <2>2, <1>k DEF RvPs
    <3>. QED BY <3>2, <3>3, <3>4, Pack
  <2>5. CASE cs[drid] # "none" /\ dlab = "imp"
    <3>1. /\ UNCHANGED <<cs, crow>> /\ dpc' = "wake" /\ rpc' = "L1019" /\ ri' = 0
          /\ wl' = refs[drid] /\ wfill' = [j \in DOMAIN refs[drid] |-> D!R!Null]
          /\ wost' = [h \in D!Ids |-> "blocked"] /\ woval' = [h \in D!Ids |-> D!R!Null]
      BY <2>1, <2>5 DEF E3745
    <3>2. drid \in SymH BY <1>0, <1>1, <2>5
    <3>3. IsList(refs[drid]) BY <2>3 DEF RA
    <3>4. DOMAIN refs[drid] \subseteq Nat \ {0} BY <3>3, ListLen
    <3>5. RvFill' BY <3>1, <3>4 DEF RvFill
    <3>6. RvDom' BY <3>1, <2>2, <1>u DEF RvDom
    <3>7. RvSym' BY <3>1, <2>2, <1>u, KSym
    <3>8. RvHv' BY <3>1, <2>2, <1>h DEF RvHv, RvPs
    <3>9. RvOwn' BY <3>1, <3>2, <2>2, Ids DEF RvOwn
    <3>10. RvRow' BY <3>1 DEF RvRow, RvPs, RvField
    <3>. QED BY <3>5, <3>6, <3>7, <3>8, <3>9, <3>10, Pack
  <2>6. CASE cs[drid] # "none" /\ dlab # "imp"
    <3>1. UNCHANGED <<cs, crow, wost, woval>> /\ dpc' = "D1019" BY <2>1, <2>6, <1>1 DEF E3745, dwake
    <3>2. RvDom' /\ RvSym' BY <3>1, <2>2, <1>u, KDom, KSym
    <3>3. RvHv' /\ RvOwn' /\ RvRow' /\ RvFill' BY <3>1, <2>2, <1>k DEF RvPs
    <3>. QED BY <3>2, <3>3, Pack
  <2>. QED BY <2>4, <2>5, <2>6
<1>2. CASE dpc = "start" /\ dlab \notin {"imp", "reg"}
  <2>1. D!T325 BY <1>2 DEF ClientStep, E3745, D!WakeStep, WakeRet, D!D1019, D!D1028, D!D1040,
          D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>2. /\ UNCHANGED <<cval, hval, pv, pi, hcur, wost, woval, crow>>
        /\ dpc' \in {"T370", "P1344"}
    BY <2>1 DEF D!T325, D!wake
  <2>0. drid \in D!Ids /\ DOMAIN cs = D!Ids BY <1>0, <1>2, Ids, <1>u DEF RvDom
  <2>3. /\ \A i \in D!Ids : cs'[i] = "init" => cs[i] = "init"
        /\ DOMAIN cs' = D!Ids
    <3>1. CASE cs[drid] = "none"
      <4>1. cs' = [cs EXCEPT ![drid] = "pending"] BY <2>1, <3>1 DEF D!T325
      <4>. QED BY <4>1, <2>0
    <3>2. CASE cs[drid] # "none"
      <4>1. cs' = cs BY <2>1, <3>2 DEF D!T325
      <4>. QED BY <4>1, <2>0
    <3>. QED BY <3>1, <3>2
  <2>4. RvDom' BY <2>2, <2>3, <1>u DEF RvDom
  <2>5. RvSym' BY <2>2, <2>3, <1>u, Ids DEF RvSym
  <2>6. RvHv' /\ RvOwn' /\ RvRow' /\ RvFill' BY <2>2, <1>k DEF RvPs
  <2>. QED BY <2>4, <2>5, <2>6, Pack
<1>3. CASE dpc = "D1019"
  <2>1. D!D1019 BY <1>3 DEF ClientStep, E3745, D!WakeStep, WakeRet, D!D1028, D!D1040, D!T325,
          D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>2. UNCHANGED <<cs, crow, cval, hval, pv, hcur, wost, woval>> /\ dpc' = "D1028"
    BY <2>1 DEF D!D1019, D!client, D!locals, D!wake
  <2>. QED BY <2>2, <1>u, <1>k, KDom, KSym, Pack DEF RvPs
<1>4. CASE dpc = "D1028"
  <2>1. D!D1028 BY <1>4 DEF ClientStep, E3745, D!WakeStep, WakeRet, D!D1019, D!D1040, D!T325,
          D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>2. drid = Root BY <1>4 DEF HI, HC
  <2>3. /\ UNCHANGED <<cval, hval, pv, pi, hcur, wost, woval>>
        /\ dpc' \in {"P1344", "ret"}
        /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = prow]
    BY <2>1 DEF D!D1028, D!wake
  <2>4. RvDom' BY <2>3, <1>u DEF RvDom
  <2>5. RvSym' BY <2>2, <2>3, <1>u, Ids DEF RvSym, RvDom
  <2>6. RvHv' /\ RvOwn' /\ RvRow' /\ RvFill' BY <2>3, <1>k DEF RvPs
  <2>. QED BY <2>4, <2>5, <2>6, Pack
<1>5. CASE dpc \in {"D1040", "T370"}
  <2>1. D!D1040 \/ D!T370 BY <1>5 DEF ClientStep, E3745, D!WakeStep, WakeRet, D!D1019, D!D1028,
          D!T325, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237
  <2>2. UNCHANGED <<cs, crow, cval, hval, pv, hcur, wost, woval>> /\ dpc' = "ret"
    BY <2>1 DEF D!D1040, D!T370, D!locals, D!wake
  <2>. QED BY <2>2, <1>u, <1>k, KDom, KSym, Pack DEF RvPs
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5

LEMMA RvRetStep ==
  ASSUME RvVI, ClientStep, dpc = "wake", rpc = "done"
  PROVE  RvVI'
<1>1. WakeRet BY RvBy
<1>u. RvDom /\ RvSym /\ RvHv /\ RvOwn /\ RvRow /\ RvFill BY Unpack
<1>2. drid \in SymH /\ drid \in D!Ids /\ hval[Root] = "obj"
  BY <1>u, Ids DEF RvOwn, RvHv, RvPs
<1>3. /\ UNCHANGED <<pv, pi, prow, hcur, drid, wost, woval>> /\ dpc' = "ret"
      /\ DOMAIN cs' = D!Ids /\ DOMAIN crow' = D!Ids /\ DOMAIN cval' = D!Ids /\ DOMAIN hval' = D!Ids
  BY <1>1, <1>u DEF WakeRet, dlocals, dwake, RvDom
<1>4. hval'[Root] = "obj" BY <1>1, <1>2, Ids DEF WakeRet
<1>5. RvSym'
  <2>. SUFFICES ASSUME NEW i \in SymH, cs'[i] = "init" PROVE cval'[i] = D!SymV(cval'[i].c)
    BY DEF RvSym
  <2>1. ~WakeRel(i) /\ i \in D!Ids BY Ids DEF WakeRel
  <2>2. CASE i = drid /\ rsst = "init" BY <2>1, <2>2, <1>1 DEF WakeRet, D!SymV
  <2>3. CASE ~(i = drid /\ rsst = "init")
    <3>1. i # drid BY <2>1, <2>3, <1>1 DEF WakeRet
    <3>2. cs'[i] = cs[i] /\ cval'[i] = cval[i] BY <2>1, <3>1, <1>1 DEF WakeRet
    <3>. QED BY <3>2, <1>u DEF RvSym
  <2>. QED BY <2>2, <2>3
<1>6. RvDom' BY <1>3, <1>u DEF RvDom
<1>7. RvHv' BY <1>3, <1>4 DEF RvHv, RvPs
<1>. QED BY <1>3, <1>5, <1>6, <1>7, KOut, Pack DEF RvPs

---- \* Invariance

THEOREM RvStep ==
  ASSUME RvVI, RA, HI, [Next]_vars
  PROVE  RvVI'
<1>1. CASE UNCHANGED vars
  BY <1>1, RvFrame DEF vars, callerV, schedV, clientV, dstate, dlocals, dwake, joinV, ghostV, RvV
<1>2. CASE Producer BY <1>2, RvProducer, RvFrame
<1>3. CASE BeginRow \/ BeginRead
  <2>1. dpc = "idle" /\ dpc' = "start" /\ UNCHANGED <<cs, crow, cval, hval, pv, hcur, wost, woval>>
    BY <1>3 DEF BeginRow, BeginRead, dwake, dstate
  <2>2. hval[Root] = "obj" BY <2>1, Unpack DEF RvHv, RvPs
  <2>3. RvHv' BY <2>1, <2>2 DEF RvHv, RvPs
  <2>. QED BY <2>1, <2>3, Unpack, KDom, KSym, KOut, Pack DEF RvPs
<1>4. CASE EndClient
  <2>1. /\ dpc = "ret" /\ dpc' = "idle" /\ UNCHANGED <<cs, crow, cval, hval>> /\ pv' = NoneV
        /\ wost' = [h \in D!Ids |-> "blocked"] /\ woval' = [h \in D!Ids |-> "null"]
    BY <1>4 DEF EndClient, ResetLocals, dstate
  <2>2. hval[Root] = "obj" BY <2>1, Unpack DEF RvHv, RvPs
  <2>3. RvHv' BY <2>1, <2>2 DEF RvHv, RvPs
  <2>4. RvDom' BY <2>1, Unpack DEF RvDom, NoneV
  <2>. QED BY <2>1, <2>3, <2>4, Unpack, KSym, KOut, Pack DEF RvPs
<1>5. CASE Finished BY <1>5, RvFrame DEF Finished, vars, callerV, schedV, clientV, dstate, dlocals,
                                         dwake, joinV, ghostV, RvV
<1>6. CASE ClientStep
  <2>1. CASE dpc = "wake" /\ rpc = "done" BY <1>6, <2>1, RvRetStep
  <2>2. CASE dpc = "wake" /\ rpc # "done" BY <1>6, <2>2, RvBy, RvWake
  <2>3. CASE dpc \in {"P1344"} \cup RvPs BY <1>6, <2>3, RvParse
  <2>4. CASE dpc \notin {"P1344", "wake"} \cup RvPs BY <1>6, <2>4, RvOther
  <2>. QED BY <2>1, <2>2, <2>3, <2>4
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF Next, Client

\* The released-value facts of one run hold throughout under CP.
THEOREM RvSpec ==
  ASSUME CP
  PROVE  Spec => []RvVI
<1>1. Init => RvVI BY RvInit
<1>2. Spec => []HI BY HSpec
<1>3. Spec => []RA BY RASpecCP
<1>4. RvVI /\ RA /\ HI /\ [Next]_vars => RvVI' BY RvStep
<1>. QED BY <1>1, <1>2, <1>3, <1>4, PTL DEF Spec
====
