---- MODULE IdpClient ----
EXTENDS IdpProducer

---- \* Client statements other than the row entry

LEMMA NoStart ==
  ASSUME HT, UNCHANGED <<wire, iq, rq>>,
         ~(dpc = "start" /\ dlab \in {"imp", "reg"}),
         ~(dpc' = "start" /\ dlab' \in {"imp", "reg"})
  PROVE  HT'
<1>1. Starting("imp")' = Starting("imp") /\ Starting("reg")' = Starting("reg") BY DEF Starting
<1>. QED BY <1>1, HTKeep

\* The statements that change no field of HC but dpc, between states with
\* no condition on prow or pi beyond those kept.
LEMMA WakeStepKeep == D!WakeStep => UNCHANGED <<CV, iq, rq>>
BY DEF D!WakeStep, D!locals, CV

LEMMA WakeRetStep ==
  ASSUME HC, WakeRet
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "wake" /\ dpc' = "ret"
<1>0. /\ dpc = "wake" /\ dpc' = "ret"
      /\ cs' = [j \in D!Ids |-> IF j = drid THEN (IF rsst = "init" THEN "init" ELSE "resolved")
                                ELSE IF WakeRel(j) THEN "init" ELSE cs[j]]
      /\ crow' = [crow EXCEPT ![drid] = IF rsst = "init" THEN <<>> ELSE prow]
      /\ UNCHANGED <<dlab, drid, prow, own, pi, after, iq, rq>>
  BY DEF WakeRet, dlocals
<1>1. dlab = "imp" /\ drid \in SymH BY <1>0, SymHEnum DEF HC
<1>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <1>0, <1>1, SymHEnum DEF HC, CSV
<1>3. DOMAIN crow' = D!Ids /\ crow'[Root] = crow[Root] BY <1>0, <1>1, SymHEnum DEF HC
<1>. QED BY <1>0, <1>1, <1>2, <1>3 DEF HC, ParseS

LEMMA D1019Step ==
  ASSUME HC, D!D1019
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "D1019" /\ dpc' = "D1028"
<1>0. dpc = "D1019" /\ dpc' = "D1028" /\ UNCHANGED <<dlab, drid, prow, own, pi, after, cs, crow, iq, rq>>
  BY DEF D!D1019, D!client, D!locals
<1>. QED BY <1>0 DEF HC, ParseS

LEMMA D1028Step ==
  ASSUME HC, D!D1028
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "D1028" /\ dpc' \in {"P1344", "ret"}
<1>0. /\ dpc = "D1028" /\ dpc' \in {"P1344", "ret"}
      /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = prow]
      /\ dpc' = "P1344" => own' = drid /\ after' = "D1040"
      /\ UNCHANGED <<dlab, drid, prow, pi, iq, rq>>
  BY DEF D!D1028
<1>1. dlab = "reg" /\ drid = Root /\ RowGood(prow) BY <1>0 DEF HC
<1>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <1>0, <1>1, SymHEnum DEF HC, CSV
<1>3. DOMAIN crow' = D!Ids /\ crow'[Root] = prow BY <1>0, <1>1, SymHEnum DEF HC
<1>. QED BY <1>0, <1>1, <1>2, <1>3 DEF HC, ParseS

LEMMA RetSteps ==
  ASSUME HC, D!D1040 \/ D!T370
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc \in {"D1040", "T370"} /\ dpc' = "ret"
<1>0. /\ dpc \in {"D1040", "T370"} /\ dpc' = "ret"
      /\ UNCHANGED <<dlab, drid, prow, own, pi, after, cs, crow, iq, rq>>
  BY DEF D!D1040, D!T370, D!locals
<1>. QED BY <1>0 DEF HC, ParseS

LEMMA T325Step ==
  ASSUME HC, D!T325
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "start" /\ dlab = "read0"
         /\ dpc' \in {"T370", "P1344"}
<1>0. /\ dpc = "start" /\ dlab \in {"read0", "readP"} /\ UNCHANGED <<dlab, drid, pi, iq, rq>>
      /\ dpc' \in {"T370", "P1344"}
  BY DEF D!T325
<1>1. dlab = "read0" /\ drid = Root BY <1>0 DEF HC
<1>2. CASE cs[drid] = "none"
  <2>1. /\ cs' = [cs EXCEPT ![drid] = "pending"] /\ dpc' = "T370"
        /\ UNCHANGED <<crow, own, after, prow>>
    BY <1>2 DEF D!T325
  <2>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <2>1, <1>1, SymHEnum DEF HC, CSV
  <2>. QED BY <1>0, <1>1, <2>1, <2>2 DEF HC, ParseS
<1>3. CASE cs[drid] = "resolved"
  <2>1. /\ dpc' = "P1344" /\ own' = drid /\ after' = "T370" /\ prow' = crow[drid]
        /\ UNCHANGED <<cs, crow>>
    BY <1>3 DEF D!T325
  <2>. QED BY <1>0, <1>1, <2>1 DEF HC, ParseS
<1>4. CASE cs[drid] \notin {"none", "resolved"}
  <2>1. dpc' = "T370" /\ UNCHANGED <<cs, crow, own, after, prow>> BY <1>4 DEF D!T325
  <2>. QED BY <1>0, <1>1, <2>1 DEF HC, ParseS
<1>. QED BY <1>2, <1>3, <1>4

LEMMA P1344Step ==
  ASSUME HC, P1344
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "P1344" /\ dpc' = "P6542"
<1>0. /\ dpc = "P1344" /\ dpc' = "P6542"
      /\ cs' = [cs EXCEPT ![own] = "blocked"] /\ crow' = [crow EXCEPT ![own] = <<>>]
      /\ pi' = 1 /\ UNCHANGED <<dlab, drid, prow, own, after, iq, rq>>
  BY DEF P1344
<1>1. own = Root /\ RowGood(prow) /\ after \in {"D1040", "T370"} BY <1>0 DEF HC, ParseS
<1>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <1>0, <1>1, SymHEnum DEF HC, CSV
<1>3. DOMAIN crow' = D!Ids /\ RowGood(crow'[Root]) BY <1>0, <1>1, SymHEnum, EmptySq DEF HC, RowGood
<1>. QED BY <1>0, <1>1, <1>2, <1>3 DEF HC, ParseS

LEMMA P6542Step ==
  ASSUME HC, D!P6542
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "P6542" /\ dpc' \in {"P1237", "P2672"}
<1>0. /\ dpc = "P6542" /\ UNCHANGED <<dlab, drid, prow, own, after, crow, iq, rq>>
  BY DEF D!P6542
<1>1. RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"} /\ pi \in Nat \ {0}
  BY <1>0 DEF HC, ParseS
<1>a. DOMAIN prow = 1 .. Len(prow) /\ Len(prow) \in Nat BY <1>1, SqLen DEF RowGood
<1>2. CASE pi > Len(prow)
  <2>1. dpc' = "P1237" /\ UNCHANGED <<cs, pi>> BY <1>2 DEF D!P6542
  <2>. QED BY <1>0, <1>1, <2>1 DEF HC, ParseS
<1>3. CASE ~(pi > Len(prow))
  <2>0. pi \in DOMAIN prow BY <1>1, <1>a, <1>3
  <2>1. \E i \in SymH : prow[pi][2] = <<"$", i>> BY <1>1, <2>0 DEF RowGood, GoodRef
  <2>2. /\ prow[pi][2][1] # "s" /\ prow[pi][2][1] # "null" /\ prow[pi][2][1] # "$@" BY <2>1
  <2>3. dpc' = "P2672" /\ UNCHANGED <<cs, pi>> BY <1>3, <2>2 DEF D!P6542
  <2>. QED BY <1>0, <1>1, <2>0, <2>3 DEF HC, ParseS
<1>. QED BY <1>2, <1>3

LEMMA P2672Step ==
  ASSUME HC, D!P2672
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "P2672" /\ dpc' = "P2695"
<1>0. /\ dpc = "P2672" /\ dpc' = "P2695"
      /\ cs' = [cs EXCEPT ![prow[pi][2][2]] = IF @ = "none" THEN "pending" ELSE @]
      /\ UNCHANGED <<dlab, drid, prow, own, pi, after, crow, iq, rq>>
  BY DEF D!P2672, D!locals
<1>1. RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"} /\ pi \in Nat \ {0}
      /\ pi \in DOMAIN prow
  BY <1>0 DEF HC, ParseS
<1>2. prow[pi][2][2] \in SymH BY <1>1 DEF RowGood, GoodRef
<1>3. /\ cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked"
      /\ cs'[prow[pi][2][2]] # "none"
  BY <1>0, <1>2, SymHEnum DEF HC, CSV
<1>. QED BY <1>0, <1>1, <1>3 DEF HC, ParseS

LEMMA P2695Step ==
  ASSUME HC, D!P2695
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "P2695" /\ dpc' \in {"P2821", "P2357"}
<1>0. /\ dpc = "P2695" /\ UNCHANGED <<dlab, drid, prow, own, pi, after, iq, rq>>
  BY DEF D!P2695, D!locals
<1>1. RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"} /\ pi \in Nat \ {0}
      /\ pi \in DOMAIN prow
  BY <1>0 DEF HC, ParseS
<1> DEFINE i == prow[pi][2][2]
<1>2. i \in SymH BY <1>1 DEF RowGood, GoodRef
<1>3. cs[i] \in {"resolved", "init", "pending"} BY <1>0, <1>2, SymHEnum DEF HC, CSV
<1>4. CASE cs[i] = "resolved"
  <2>1. /\ cs' = [cs EXCEPT ![i] = "init"] /\ crow' = [crow EXCEPT ![i] = <<>>]
        /\ dpc' = "P2821"
    BY <1>4 DEF D!P2695
  <2>2. cs' \in [D!Ids -> CSV] /\ \A j \in SymH : cs'[j] # "blocked" BY <2>1, <1>2, SymHEnum DEF HC, CSV
  <2>3. DOMAIN crow' = D!Ids /\ crow'[Root] = crow[Root] BY <2>1, <1>2, SymHEnum DEF HC
  <2>. QED BY <1>0, <1>1, <2>1, <2>2, <2>3 DEF HC, ParseS
<1>5. CASE cs[i] = "init"
  <2>1. dpc' = "P2821" /\ UNCHANGED <<cs, crow>> BY <1>5 DEF D!P2695
  <2>. QED BY <1>0, <1>1, <2>1 DEF HC, ParseS
<1>6. CASE cs[i] = "pending"
  <2>1. dpc' = "P2357" /\ UNCHANGED <<cs, crow>> BY <1>6 DEF D!P2695
  <2>. QED BY <1>0, <1>1, <2>1 DEF HC, ParseS
<1>. QED BY <1>3, <1>4, <1>5, <1>6

LEMMA FieldSteps ==
  ASSUME HC, D!P2821 \/ P2357
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc \in {"P2821", "P2357"} /\ dpc' = "P6542"
<1>0. /\ dpc \in {"P2821", "P2357"} /\ dpc' = "P6542" /\ pi' = pi + 1
      /\ UNCHANGED <<dlab, drid, prow, own, after, cs, crow, iq, rq>>
  BY DEF D!P2821, P2357, D!client
<1>1. RowGood(prow) /\ own = Root /\ after \in {"D1040", "T370"} /\ pi \in Nat \ {0}
  BY <1>0 DEF HC, ParseS
<1>. QED BY <1>0, <1>1 DEF HC, ParseS

LEMMA P1237Step ==
  ASSUME HC, P1237
  PROVE  HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dpc = "P1237" /\ dpc' \in {"D1040", "T370"}
<1>0. /\ dpc = "P1237" /\ dpc' = after
      /\ cs' = IF hcur /\ hdeps[own] > 0 THEN cs ELSE [cs EXCEPT ![own] = "init"]
      /\ UNCHANGED <<dlab, drid, prow, own, pi, after, crow, iq, rq>>
  BY DEF P1237, dlocals
<1>1. own = Root /\ after \in {"D1040", "T370"} BY <1>0 DEF HC, ParseS
<1>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <1>0, <1>1, SymHEnum DEF HC, CSV
<1>. QED BY <1>0, <1>1, <1>2 DEF HC, ParseS

---- \* Row entry, row start, read start and return

LEMMA E3745Step ==
  ASSUME CP, HI, E3745, UNCHANGED <<PV, wire>>
  PROVE  HI'
<1>0. /\ dpc = "start" /\ dlab \in {"imp", "reg"} /\ dpc' \in {"ret", "wake", "D1019"}
      /\ UNCHANGED <<dlab, drid, own, pi, after>>
  BY DEF E3745
<1>h. /\ IsSq(iq) /\ \A j \in DOMAIN iq : iq[j].id \in SymH
      /\ IsSq(rq) /\ \A j \in DOMAIN rq : AbsOK(rq[j])
      /\ IsSq(wire) /\ \A j \in DOMAIN wire : wire[j].tag \in {"imp", "reg"}
      /\ Len(iq) = NT(wire, "imp") + Starting("imp")
      /\ Len(rq) = NT(wire, "reg") + Starting("reg")
      /\ NT(wire, "imp") \in Nat /\ NT(wire, "reg") \in Nat
  BY TagFinite DEF HI, HT
<1>p. HP' BY HPFrame DEF HI
<1>s. Starting("imp")' = 0 /\ Starting("reg")' = 0 BY <1>0 DEF Starting
<1>1. CASE dlab = "imp"
  <2>0. drid \in SymH /\ Starting("imp") = 1 /\ Starting("reg") = 0 BY <1>0, <1>1, SymHEnum DEF HI, HC, Starting
  <2>1. iq' = Tail(iq) /\ rq' = rq BY <1>1 DEF E3745
  <2>2. iq # <<>> BY <1>h, <2>0, SqLen
  <2>3. /\ IsSq(Tail(iq)) /\ Len(Tail(iq)) = Len(iq) - 1
        /\ DOMAIN Tail(iq) = 1 .. Len(iq) - 1
        /\ \A j \in 1 .. Len(iq) - 1 : Tail(iq)[j] = iq[j + 1]
        /\ DOMAIN iq = 1 .. Len(iq)
    BY <1>h, <2>2, TailSq, SqLen
  <2>4. HT' BY <1>h, <1>s, <2>0, <2>1, <2>3 DEF HT
  <2>5. CASE cs[drid] = "none"
    <3>1. /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = RowH]
          /\ dpc' = "ret"
      BY <2>5 DEF E3745
    <3>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <2>0, <3>1, SymHEnum DEF HI, HC, CSV
    <3>3. DOMAIN crow' = D!Ids /\ crow'[Root] = crow[Root] BY <2>0, <3>1, SymHEnum DEF HI, HC
    <3>4. HC' BY <1>0, <1>1, <2>0, <3>1, <3>2, <3>3 DEF HI, HC, ParseS
    <3>. QED BY <1>p, <2>4, <3>4 DEF HI
  <2>6. CASE cs[drid] # "none"
    <3>1. dpc' = "wake" /\ UNCHANGED <<cs, crow>> BY <1>1, <2>6 DEF E3745
    <3>4. HC' BY <1>0, <1>1, <2>0, <3>1 DEF HI, HC, ParseS
    <3>. QED BY <1>p, <2>4, <3>4 DEF HI
  <2>. QED BY <2>5, <2>6
<1>2. CASE dlab = "reg"
  <2>0. drid = Root /\ Starting("imp") = 0 /\ Starting("reg") = 1 BY <1>0, <1>2 DEF HI, HC, Starting
  <2>1. rq' = Tail(rq) /\ iq' = iq /\ RowH = EncRowH(Head(rq)) BY <1>2 DEF E3745, RowH
  <2>2. rq # <<>> BY <1>h, <2>0, SqLen
  <2>3. /\ IsSq(Tail(rq)) /\ Len(Tail(rq)) = Len(rq) - 1
        /\ DOMAIN Tail(rq) = 1 .. Len(rq) - 1
        /\ \A j \in 1 .. Len(rq) - 1 : Tail(rq)[j] = rq[j + 1]
        /\ DOMAIN rq = 1 .. Len(rq) /\ Head(rq) = rq[1]
    BY <1>h, <2>2, TailSq, SqLen
  <2>4. HT' BY <1>h, <1>s, <2>0, <2>1, <2>3 DEF HT
  <2>h. AbsOK(Head(rq))
    <3>1. Len(rq) >= 1 BY <1>h, <2>0, SqLen
    <3>. QED BY <1>h, <2>3, <3>1
  <2>g. RowGood(RowH) BY <2>1, <2>h, EncRowOK
  <2>5. CASE cs[drid] = "none"
    <3>1. /\ cs' = [cs EXCEPT ![drid] = "resolved"] /\ crow' = [crow EXCEPT ![drid] = RowH]
          /\ dpc' = "ret"
      BY <2>5 DEF E3745
    <3>2. cs' \in [D!Ids -> CSV] /\ \A i \in SymH : cs'[i] # "blocked" BY <2>0, <3>1, SymHEnum DEF HI, HC, CSV
    <3>3. DOMAIN crow' = D!Ids /\ RowGood(crow'[Root]) BY <2>0, <2>g, <3>1, SymHEnum DEF HI, HC
    <3>4. HC' BY <1>0, <1>2, <2>0, <3>1, <3>2, <3>3 DEF HI, HC, ParseS
    <3>. QED BY <1>p, <2>4, <3>4 DEF HI
  <2>6. CASE cs[drid] # "none"
    <3>1. dpc' = "D1019" /\ prow' = RowH /\ UNCHANGED <<cs, crow>> BY <1>2, <2>6 DEF E3745
    <3>4. HC' BY <1>0, <1>2, <2>0, <2>g, <3>1 DEF HI, HC, ParseS
    <3>. QED BY <1>p, <2>4, <3>4 DEF HI
  <2>. QED BY <2>5, <2>6
<1>. QED BY <1>0, <1>1, <1>2

LEMMA StartHC ==
  ASSUME HC, dpc' = "start", UNCHANGED <<cs, crow, prow, own, pi, after>>,
         (dlab' = "imp" /\ drid' \in SymH) \/ (dlab' \in {"reg", "read0"} /\ drid' = Root)
  PROVE  HC'
<1>3. dpc' \notin ParseS \cup {"wake", "D1019", "D1028", "idle"} BY DEF ParseS
<1>. QED BY <1>3 DEF HC, ParseS

LEMMA BeginRowStep ==
  ASSUME HI, BeginRow
  PROVE  HI'
<1>0. /\ dpc = "idle" /\ wire # <<>> /\ dpc' = "start"
      /\ dlab' = Head(wire).tag /\ wire' = Tail(wire)
      /\ drid' = (IF Head(wire).tag = "imp" THEN Head(iq) ELSE Head(rq)).id
      /\ UNCHANGED <<PV, iq, rq, prow, own, pi, after, cs, crow>>
  BY DEF BeginRow, callerV, dstate, PV
<1>h. /\ IsSq(iq) /\ \A j \in DOMAIN iq : iq[j].id \in SymH
      /\ IsSq(rq) /\ \A j \in DOMAIN rq : AbsOK(rq[j])
      /\ IsSq(wire) /\ \A j \in DOMAIN wire : wire[j].tag \in {"imp", "reg"}
      /\ Len(iq) = NT(wire, "imp") /\ Len(rq) = NT(wire, "reg")
  BY <1>0, TagFinite DEF HI, HT, Starting
<1>w. /\ IsSq(Tail(wire)) /\ DOMAIN Tail(wire) = 1 .. Len(wire) - 1
      /\ \A j \in 1 .. Len(wire) - 1 : Tail(wire)[j] = wire[j + 1]
      /\ Head(wire) = wire[1] /\ DOMAIN wire = 1 .. Len(wire) /\ Len(wire) \in Nat \ {0}
  BY <1>0, <1>h, TailSq, SqLen
<1>t. /\ NT(wire, "imp") = NT(Tail(wire), "imp") + (IF Head(wire).tag = "imp" THEN 1 ELSE 0)
      /\ NT(wire, "reg") = NT(Tail(wire), "reg") + (IF Head(wire).tag = "reg" THEN 1 ELSE 0)
      /\ NT(Tail(wire), "imp") \in Nat /\ NT(Tail(wire), "reg") \in Nat
  BY <1>0, <1>h, TagTail
<1>g. Head(wire).tag \in {"imp", "reg"} BY <1>h, <1>w
<1>p. HP' BY <1>0, HPFrame DEF HI
<1>1. HT'
  <2>1. Starting("imp")' = (IF Head(wire).tag = "imp" THEN 1 ELSE 0)
        /\ Starting("reg")' = (IF Head(wire).tag = "reg" THEN 1 ELSE 0)
    BY <1>0 DEF Starting
  <2>2. \A j \in DOMAIN wire' : wire'[j].tag \in {"imp", "reg"} BY <1>0, <1>h, <1>w
  <2>. QED BY <1>0, <1>h, <1>w, <1>t, <1>g, <2>1, <2>2 DEF HT
<1>2. HC'
  <2>1. CASE Head(wire).tag = "imp"
    <3>1. Len(iq) >= 1 /\ Head(iq) = iq[1] /\ DOMAIN iq = 1 .. Len(iq)
      <4>1. iq # <<>> BY <1>h, <1>t, <2>1, SqLen
      <4>. QED BY <4>1, <1>h, <1>t, <2>1, SqLen, TailSq
    <3>a. drid' = Head(iq).id /\ dlab' = "imp" BY <1>0, <2>1
    <3>b. 1 \in DOMAIN iq BY <3>1
    <3>c. iq[1].id \in SymH BY <1>h, <3>b
    <3>2. drid' \in SymH /\ dlab' = "imp" BY <3>a, <3>c, <3>1
    <3>. QED BY <1>0, <3>2, StartHC DEF HI
  <2>2. CASE Head(wire).tag = "reg"
    <3>1. Len(rq) >= 1 /\ Head(rq) = rq[1] /\ DOMAIN rq = 1 .. Len(rq)
      <4>1. rq # <<>> BY <1>h, <1>t, <2>2, SqLen
      <4>. QED BY <4>1, <1>h, <1>t, <2>2, SqLen, TailSq
    <3>2. drid' = Root /\ dlab' = "reg" BY <1>0, <1>h, <2>2, <3>1 DEF AbsOK
    <3>. QED BY <1>0, <3>2, StartHC DEF HI
  <2>. QED BY <1>g, <2>1, <2>2
<1>. QED BY <1>p, <1>1, <1>2 DEF HI

LEMMA BeginReadStep ==
  ASSUME HI, BeginRead
  PROVE  HI'
<1>0. /\ dpc = "idle" /\ dpc' = "start" /\ dlab' = "read0" /\ drid' = Root
      /\ UNCHANGED <<PV, wire, iq, rq, prow, own, pi, after, cs, crow>>
  BY DEF BeginRead, callerV, dstate, joinV, PV
<1>p. HP' BY <1>0, HPFrame DEF HI
<1>1. HT' BY <1>0, NoStart DEF HI
<1>2. HC' BY <1>0 DEF HI, HC, ParseS
<1>. QED BY <1>p, <1>1, <1>2 DEF HI

LEMMA EndClientStep ==
  ASSUME HI, EndClient
  PROVE  HI'
<1>0. /\ dpc = "ret" /\ dpc' = "idle" /\ dlab' = "none"
      /\ UNCHANGED <<PV, wire, iq, rq, cs, crow>>
  BY DEF EndClient, callerV, dstate, joinV, PV
<1>p. HP' BY <1>0, HPFrame DEF HI
<1>1. HT' BY <1>0, NoStart DEF HI
<1>2. HC' BY <1>0 DEF HI, HC, ParseS
<1>. QED BY <1>p, <1>1, <1>2 DEF HI

LEMMA ClientSteps ==
  ASSUME CP, HI, ClientStep
  PROVE  HI'
<1>0. /\ UNCHANGED <<PV, wire>>
      /\ \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
         \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
         \/ P2357 \/ P1237
  BY DEF ClientStep, callerV, joinV, PV
<1>p. HP' BY <1>0, HPFrame DEF HI
<1>c. HC /\ HT BY DEF HI
\* The statements other than the row entry leave iq, rq and dlab and
\* neither start nor reach a row start.
<1>1. CASE E3745 BY <1>0, <1>1, E3745Step
<1>2. CASE D!WakeStep
  <2>1. UNCHANGED <<CV, iq, rq>> BY <1>2, WakeStepKeep
  <2>. QED BY <1>0, <2>1, HIFrame
<1>3. CASE \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040 \/ D!T370 \/ P1344 \/ D!P6542
           \/ D!P2672 \/ D!P2695 \/ D!P2821 \/ P2357 \/ P1237
  <2>1. /\ HC' /\ UNCHANGED <<iq, rq, dlab>>
        /\ dpc \notin {"start"} /\ dpc' \notin {"start"}
    BY <1>c, <1>3, WakeRetStep, D1019Step, D1028Step, RetSteps, P1344Step, P6542Step,
       P2672Step, P2695Step, FieldSteps, P1237Step
  <2>2. HT' BY <1>0, <1>c, <2>1, NoStart
  <2>. QED BY <1>p, <2>1, <2>2 DEF HI
<1>4. CASE D!T325
  <2>1. /\ HC' /\ UNCHANGED <<iq, rq, dlab>> /\ dlab = "read0"
        /\ dpc' \notin {"start"}
    BY <1>c, <1>4, T325Step
  <2>2. HT' BY <1>0, <1>c, <2>1, NoStart
  <2>. QED BY <1>p, <2>1, <2>2 DEF HI
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4

---- \* Invariance

LEMMA SchedKeep == Sched => UNCHANGED <<PV, CV, wire, iq, rq>>
BY DEF Sched, callerV, clientV, joinV, dstate, dlocals, PV, CV

THEOREM HStep ==
  ASSUME CP, HI, [Next]_vars
  PROVE  HI'
<1>1. CASE Sched BY <1>1, SchedKeep, HIFrame
<1>2. CASE BeginWalk \/ EndWalk BY <1>2, WalkEdges
<1>3. CASE CallerStep BY <1>3, CallerSteps
<1>4. CASE FlushImp BY <1>4, FlushImpStep
<1>5. CASE FlushReg BY <1>5, FlushRegStep
<1>6. CASE BeginRow BY <1>6, BeginRowStep
<1>7. CASE ClientStep BY <1>7, ClientSteps
<1>8. CASE EndClient BY <1>8, EndClientStep
<1>9. CASE BeginRead BY <1>9, BeginReadStep
<1>10. CASE Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<PV, CV, wire, iq, rq>>
    BY <1>10 DEF Finished, vars, callerV, clientV, joinV, dstate, dlocals, PV, CV
  <2>. QED BY <2>1, HIFrame
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10 DEF Next, Producer, Client

THEOREM HSpec ==
  ASSUME CP
  PROVE  Spec => []HI
<1>1. Init => HI BY HInit
<1>2. HI /\ [Next]_vars => HI' BY HStep
<1>. QED BY <1>1, <1>2, PTL DEF Spec

---- \* The ID-domain premise of RootAccount

\* The three conjuncts of RootAccount!IDP, stated over the live variables.
\* IdpLink.tla checks that they are that operator.
IdpStart == dpc = "start" /\ dlab = "imp" => drid \in D!Ids \ {Root}
IdpRef == dpc = "P2357" => prow[pi][2][2] \in D!Ids
IdpCase == dpc = "P2695" => cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}

THEOREM HIdp == HI => IdpStart /\ IdpRef /\ IdpCase
<1>. SUFFICES ASSUME HI PROVE IdpStart /\ IdpRef /\ IdpCase OBVIOUS
<1>1. IdpStart BY SymHEnum DEF HI, HC, IdpStart
<1>2. ASSUME dpc \in {"P2357", "P2695"} PROVE prow[pi][2][2] \in SymH
  <2>1. RowGood(prow) /\ pi \in DOMAIN prow BY <1>2 DEF HI, HC, ParseS
  <2>. QED BY <2>1 DEF RowGood, GoodRef
<1>3. IdpRef BY <1>2, SymHEnum DEF IdpRef
<1>4. IdpCase
  <2>1. ASSUME dpc = "P2695" PROVE cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}
    <3>1. prow[pi][2][2] \in SymH BY <1>2, <2>1
    <3>. QED BY <2>1, <3>1, SymHEnum DEF HI, HC, CSV
  <2>. QED BY <2>1 DEF IdpCase
<1>. QED BY <1>1, <1>3, <1>4

THEOREM IdpSpec ==
  ASSUME CP
  PROVE  Spec => [](IdpStart /\ IdpRef /\ IdpCase)
<1>1. Spec => []HI BY HSpec
<1>2. [](HI => IdpStart /\ IdpRef /\ IdpCase) BY HIdp, PTL
<1>. QED BY <1>1, <1>2, PTL
====
