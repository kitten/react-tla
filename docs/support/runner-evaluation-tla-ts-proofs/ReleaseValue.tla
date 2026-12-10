---- MODULE ReleaseValue ----
EXTENDS FlightScalarRunWake, TLAPS

\* Released values of one live H run, for the deletion product in
\* RootReleaseValue (LLP 0173 B11). RvVI is a state fact of the run:
\* the wake fills each listed slot before it returns, the root handler
\* value is the object outside its own parse, a released root carries the
\* object, and each initialized symbol chunk holds a symbol. ReleaseValueRun
\* proves Spec => []RvVI under CP. The lemmas below restate the parse,
\* fill and return statements by their effect on the field values.

RvSlot(k) == <<"f", k>>
\* A root reference of the woken list at slot s.
RvListed(s) == \E j \in DOMAIN wl : wl[j].h = Root /\ wl[j].s = s
\* The symbol key of the woken import row.
RvC == prow[1][2][2]
\* The parse statements after the entry P1344.
RvPs == {"P6542", "P2672", "P2695", "P2821", "P2357", "P1237"}
RvField == {"P2672", "P2695", "P2821", "P2357"}

RvFill ==
  dpc = "wake" =>
    /\ DOMAIN wfill = DOMAIN wl
    /\ \A j \in DOMAIN wl : j < ri => wfill[j] = D!R!Sym
    /\ rpc \in {"L2226", "L2273", "L2045", "L2016"} => wfill[ri] = D!R!Sym
    /\ rpc = "done" => \A j \in DOMAIN wl : wfill[j] = D!R!Sym

RvDom ==
  /\ DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids /\ DOMAIN cval = D!Ids
  /\ DOMAIN hval = D!Ids /\ DOMAIN wost = D!Ids /\ DOMAIN woval = D!Ids
  /\ DOMAIN pv = 1 .. NF
RvSym == \A i \in SymH : cs[i] = "init" => cval[i] = D!SymV(cval[i].c)
RvHv ==
  /\ dpc \notin RvPs => hval[Root] = "obj"
  /\ dpc \in RvPs => hval[Root] = "obj" \/ hcur
RvOwn ==
  dpc = "wake" => drid \in SymH /\ (wost[Root] = "init" => woval[Root] = D!R!Obj)
RvRow ==
  /\ dpc \in RvPs => pi \in Nat \ {0}
  /\ dpc = "P6542" /\ ~(pi > Len(prow)) => prow[pi][2][1] = "$"
  /\ dpc \in RvField => prow[pi][2][2] \in SymH
  /\ dpc = "P2695" => cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}

RvVI == RvDom /\ RvSym /\ RvHv /\ RvOwn /\ RvRow /\ RvFill

---- \* Dispatch

LEMMA RvBy ==
  ASSUME ClientStep
  PROVE  /\ dpc = "wake" /\ rpc = "done" => WakeRet
         /\ dpc = "wake" /\ rpc # "done" => D!WakeStep
         /\ dpc = "P1344" => P1344
         /\ dpc = "P6542" => D!P6542
         /\ dpc = "P2672" => D!P2672
         /\ dpc = "P2695" => D!P2695
         /\ dpc = "P2821" => D!P2821
         /\ dpc = "P2357" => P2357
         /\ dpc = "P1237" => P1237
<1>1. \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
      \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
      \/ P2357 \/ P1237
  BY DEF ClientStep
<1>2. D!WakeStep => rpc # "done"
  BY DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034, D!R!L1040, D!R!L729, D!R!L2215,
         D!R!L2226, D!R!L2273, D!R!L2045, D!R!L2016
<1>. QED BY <1>1, <1>2 DEF E3745, WakeRet, D!WakeStep, D!D1019, D!D1028, D!D1040, D!T325,
            D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237

---- \* Effects on the field values

\* WakeRet: each listed root slot gets the symbol, a released root carries
\* the object, and the woken chunk then reads the row's key.
LEMMA RvRet ==
  ASSUME RvVI, ClientStep, dpc = "wake", rpc = "done"
  PROVE  /\ \A s \in A!Slots : obj'[s] = IF RvListed(s) THEN D!SymV(RvC) ELSE obj[s]
         /\ WakeRel(Root) => cs'[Root] = "init" /\ cval'[Root] = D!ObjV
         /\ ~WakeRel(Root) => cs'[Root] = cs[Root] /\ cval'[Root] = cval[Root]
         /\ cs'[drid] \in {"init", "resolved"}
         /\ D!KeyOf(drid)' = RvC
<1>1. WakeRet BY RvBy
<1>2. \A j \in DOMAIN wl : wfill[j] = D!R!Sym BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow, RvFill
<1>3. ASSUME NEW s \in A!Slots
      PROVE  (\E j \in DOMAIN wl : wl[j].h = Root /\ wl[j].s = s /\ wfill[j] = D!R!Sym)
               = RvListed(s)
  BY <1>2 DEF RvListed
<1>4. \A s \in A!Slots : obj'[s] = IF RvListed(s) THEN D!SymV(RvC) ELSE obj[s]
  BY <1>1, <1>3 DEF WakeRet, RvC
<1>5. drid \in SymH /\ drid # Root /\ drid \in D!Ids /\ Root \in D!Ids
  BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow, SymH, Root, D!Root, D!Ids
<1>6. WakeRel(Root) => wost[Root] = "init" BY DEF WakeRel
<1>7. WakeRel(Root) => cs'[Root] = "init" /\ cval'[Root] = D!ObjV
  <2>1. wost[Root] = "init" => woval[Root] = D!R!Obj BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow
  <2>2. D!OvalV(D!R!Obj, RvC) = D!ObjV BY DEF D!OvalV, D!R!Obj, D!R!Sym
  <2>. QED BY <1>1, <1>5, <1>6, <2>1, <2>2 DEF WakeRet, RvC
<1>8. ~WakeRel(Root) => cs'[Root] = cs[Root] /\ cval'[Root] = cval[Root]
  BY <1>1, <1>5 DEF WakeRet
<1>9. cs'[drid] \in {"init", "resolved"} BY <1>1, <1>5 DEF WakeRet
<1>10. D!KeyOf(drid)' = RvC
  <2>0. drid' = drid BY <1>1 DEF WakeRet, dlocals
  <2>1. CASE rsst = "init"
    <3>1. cs'[drid] = "init" /\ cval'[drid] = D!SymV(RvC) BY <2>1, <1>1, <1>5 DEF WakeRet, RvC
    <3>. QED BY <3>1, <2>0 DEF D!KeyOf, D!SymV
  <2>2. CASE rsst # "init"
    <3>1. cs'[drid] = "resolved" /\ crow'[drid] = prow BY <2>2, <1>1, <1>5 DEF WakeRet, RvVI, RvDom
    <3>. QED BY <3>1, <2>0 DEF D!KeyOf, RvC
  <2>. QED BY <2>1, <2>2
<1>. QED BY <1>4, <1>7, <1>8, <1>9, <1>10

\* The field statements that write the parsed value.
LEMMA RvP2357 ==
  ASSUME ClientStep, dpc = "P2357"
  PROVE  pv' = [pv EXCEPT ![pi] = D!NullV] /\ pi' = pi + 1 /\ dpc' = "P6542"
BY RvBy DEF P2357

LEMMA RvP2821 ==
  ASSUME ClientStep, dpc = "P2821"
  PROVE  pv' = [pv EXCEPT ![pi] = cval[prow[pi][2][2]]] /\ pi' = pi + 1 /\ dpc' = "P6542"
BY RvBy DEF D!P2821

\* The parse statements that write no value.
LEMMA RvParseKeep ==
  ASSUME RvVI, ClientStep, dpc \in {"P6542", "P2672", "P2695", "P1237"}
  PROVE  pv' = pv /\ pi' = pi
<1>1. CASE dpc = "P6542"
  <2>1. D!P6542 BY <1>1, RvBy
  <2>2. CASE pi > Len(prow) BY <2>1, <2>2 DEF D!P6542
  <2>3. CASE ~(pi > Len(prow))
    <3>1. prow[pi][2][1] = "$" BY <1>1, <2>3 DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow
    <3>. QED BY <2>1, <2>3, <3>1 DEF D!P6542
  <2>. QED BY <2>2, <2>3
<1>2. CASE dpc = "P2672" BY <1>2, RvBy DEF D!P2672, D!locals
<1>3. CASE dpc = "P2695"
  <2>1. D!P2695 BY <1>3, RvBy
  <2>. QED BY <2>1 DEF D!P2695, D!locals
<1>4. CASE dpc = "P1237" BY <1>4, RvBy DEF P1237, dlocals
<1>. QED BY <1>1, <1>2, <1>3, <1>4

LEMMA RvP1344 ==
  ASSUME ClientStep, dpc = "P1344"
  PROVE  pi' = 1 /\ dpc' = "P6542"
BY RvBy DEF P1344

\* P1237: the root object takes the parsed value of each field.
LEMMA RvP1237 ==
  ASSUME ClientStep, dpc = "P1237"
  PROVE  \A k \in 1 .. NF : obj'[RvSlot(k)] = pv[k]
<1>1. P1237 BY RvBy
<1>2. \A k \in 1 .. NF : RvSlot(k) \in A!Slots /\ A!Rank(RvSlot(k)) = k
  BY DEF RvSlot, A!Slots, A!FSlots, A!PSlots, A!Rank
<1>. QED BY <1>1, <1>2 DEF P1237

\* P2695 initializes a resolved symbol chunk with its own key.
LEMMA RvKeyP2695 ==
  ASSUME RvVI, ClientStep, dpc = "P2695", NEW i \in D!Ids,
         cs[i] \in {"resolved", "init"}
  PROVE  cs'[i] \in {"resolved", "init"} /\ D!KeyOf(i)' = D!KeyOf(i)
<1>1. D!P2695 BY RvBy
<1>2. prow[pi][2][2] \in SymH BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow, RvField
<1>3. prow[pi][2][2] \in D!Ids BY <1>2 DEF SymH
<1>4. cs[prow[pi][2][2]] \in {"resolved", "init", "pending"} BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow
<1>5. DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids /\ DOMAIN cval = D!Ids BY DEF RvVI, RvDom, RvSym, RvHv, RvOwn, RvRow
<1>6. CASE i = prow[pi][2][2]
  <2>1. CASE cs[i] = "resolved"
    <3>1. cs'[i] = "init" /\ cval'[i] = D!SymV(crow[i][1][2][2])
      BY <1>1, <1>3, <1>5, <1>6, <2>1 DEF D!P2695
    <3>. QED BY <3>1, <2>1 DEF D!KeyOf, D!SymV
  <2>2. CASE cs[i] = "init"
    <3>1. UNCHANGED <<cs, crow, cval>> BY <1>1, <1>6, <2>2 DEF D!P2695
    <3>. QED BY <3>1, <2>2 DEF D!KeyOf
  <2>. QED BY <2>1, <2>2
<1>7. CASE i # prow[pi][2][2]
  <2>1. cs'[i] = cs[i] /\ crow'[i] = crow[i] /\ cval'[i] = cval[i]
    BY <1>1, <1>3, <1>4, <1>5, <1>7 DEF D!P2695
  <2>. QED BY <2>1 DEF D!KeyOf
<1>. QED BY <1>6, <1>7
====
