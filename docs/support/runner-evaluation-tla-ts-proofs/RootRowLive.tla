---- MODULE RootRowLive ----
EXTENDS IdpClient, RootRow

\* RP uses the live client provenance, independently of the authored
\* BR/SR and the deletion correspondence in RootListProj.
\* The proof is symbolic. No Q60 reduction or finite schedule is used.
THEOREM HIRootRow == HI => RP
BY DEF HI, HC, RP

THEOREM RPSpec ==
  ASSUME CP
  PROVE  Spec => []RP
<1>1. Spec => []HI BY HSpec
<1>2. [](HI => RP) BY HIRootRow, PTL
<1>. QED BY <1>1, <1>2, PTL

CONSTANT AuthoredRow

\* One-run premise on the actual record captured by BeginRow. No
\* requirement on inputs, import rows or pairs of runs is added here.
Capture == (BeginRow /\ dlab' = "reg") => EncRowH(chead') = AuthoredRow
RegStart == dpc = "start" /\ dlab = "reg"
RowIdentity ==
  /\ RegStart => EncRowH(Head(rq)) = AuthoredRow
  /\ cs[Root] = "resolved" => crow[Root] = AuthoredRow
  /\ dpc \in {"D1019", "D1028"} \cup ParseS => prow = AuthoredRow

LEMMA RowIdentityInit == Init => RowIdentity
<1>1. Init => dpc = "idle" /\ cs[Root] = "none" BY SymHEnum DEF Init
<1>. QED BY <1>1 DEF RowIdentity, RegStart, ParseS

LEMMA RegHeadAppend ==
  ASSUME HT, RegStart, NEW r
  PROVE Head(Append(rq, r)) = Head(rq)
<1>1. IsSq(rq) /\ Len(rq) = NT(wire, "reg") + 1 /\ NT(wire, "reg") \in Nat
  BY TagFinite DEF HT, RegStart, Starting
<1>2. Len(rq) \in Nat \ {0} /\ rq # <<>> BY <1>1, SqLen
<1>3. IsSq(Append(rq, r)) /\ Len(Append(rq, r)) = Len(rq) + 1
      /\ Append(rq, r)[1] = rq[1]
  BY <1>1, <1>2, AppendSq
<1>4. Len(Append(rq, r)) # Len(<<>>) BY <1>2, <1>3, EmptySq
<1>5. Append(rq, r) # <<>> BY <1>4
<1>. QED BY <1>1, <1>2, <1>3, <1>5, TailSq

LEMMA ProducerIdentity ==
  ASSUME HT, RowIdentity, Producer
  PROVE RowIdentity'
<1>1. UNCHANGED <<dpc, dlab, cs, crow, prow>>
  BY DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
         clientV, dstate, dlocals
<1>2. rq' = rq \/ rq' = Append(rq, C!AbsRow(Head(reg)))
  BY DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
         Write, clientV
<1>3. RegStart' => Head(rq') = Head(rq)
  BY <1>1, <1>2, RegHeadAppend DEF RegStart
<1>. QED BY <1>1, <1>3 DEF RowIdentity, RegStart

LEMMA ClientIdentity ==
  ASSUME HI, RowIdentity, ClientStep
  PROVE RowIdentity'
<1>0. /\ DOMAIN cs = D!Ids /\ DOMAIN crow = D!Ids /\ Root \in D!Ids
      /\ (dpc # "idle" => (dlab = "imp" /\ drid \in SymH)
                           \/ (dlab \in {"reg", "read0"} /\ drid = Root))
      /\ (dpc = "wake" => dlab = "imp")
      /\ (dpc \in ParseS => own = Root /\ after \in {"D1040", "T370"})
  BY SymHEnum DEF HI, HC, CSV
<1>1. CASE E3745
  <2>1. drid \in D!Ids /\ (dlab = "reg" => drid = Root /\ RowH = AuthoredRow)
        /\ (dlab = "imp" => drid # Root)
    BY <1>0, <1>1, SymHEnum DEF E3745, RowIdentity, RegStart, RowH
  <2>. QED BY <1>0, <1>1, <2>1 DEF E3745, RowIdentity, RegStart, ParseS
<1>2. CASE D!D1028
  <2>1. drid = Root BY <1>0, <1>2 DEF HI, HC, D!D1028
  <2>. QED BY <1>0, <1>2, <2>1 DEF D!D1028, RowIdentity, RegStart, ParseS
<1>3. CASE D!T325
  <2>1. drid = Root BY <1>0, <1>3 DEF D!T325
  <2>. QED BY <1>0, <1>3, <2>1 DEF D!T325, RowIdentity, RegStart, ParseS
<1>4. CASE P1344
  <2>1. own = Root BY <1>0, <1>4 DEF P1344, ParseS
  <2>. QED BY <1>0, <1>4, <2>1 DEF P1344, RowIdentity, RegStart, ParseS
<1>5. CASE WakeRet
  <2>1. drid # Root BY <1>0, <1>5, SymHEnum DEF WakeRet
  <2>. QED BY <1>0, <1>5, <2>1 DEF WakeRet, RowIdentity, RegStart, ParseS, WakeRel
<1>6. CASE D!WakeStep
  BY <1>6, WakeStepKeep DEF D!WakeStep, CV, RowIdentity, RegStart, ParseS
<1>7. CASE D!D1019 \/ D!D1040 \/ D!T370
  BY <1>7 DEF D!D1019, D!D1040, D!T370, D!client, D!locals,
             RowIdentity, RegStart, ParseS
<1>8. CASE D!P6542 \/ D!P2672 \/ D!P2821 \/ P2357
  <2>1. dpc \in ParseS /\ dpc' \in ParseS /\ UNCHANGED <<prow, crow>>
    BY <1>8 DEF D!P6542, D!P2672, D!P2821, P2357, D!client, D!locals, ParseS
  <2>2. cs'[Root] = "resolved" => cs[Root] = "resolved"
    BY <1>0, <1>8 DEF D!P6542, D!P2672, D!P2821, P2357, D!client
  <2>. QED BY <2>1, <2>2 DEF RowIdentity, RegStart, ParseS
<1>9. CASE D!P2695
  <2>1. dpc = "P2695" /\ UNCHANGED prow BY <1>9 DEF D!P2695, D!locals
  <2>2. cs[prow[pi][2][2]] \in {"resolved", "init", "pending"}
    BY <2>1, HIdp DEF IdpCase
  <2>3. dpc' \in ParseS /\ (cs'[Root] = "resolved" =>
          cs[Root] = "resolved" /\ crow'[Root] = crow[Root])
    BY <1>0, <1>9, <2>2 DEF D!P2695, ParseS
  <2>. QED BY <2>1, <2>3 DEF RowIdentity, RegStart, ParseS
<1>10. CASE P1237
  <2>1. after \in {"D1040", "T370"} BY <1>0, <1>10 DEF P1237, ParseS
  <2>. QED BY <1>0, <1>10, <2>1 DEF P1237, RowIdentity, RegStart, ParseS
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7, <1>8, <1>9, <1>10 DEF ClientStep

LEMMA RowIdentityStep ==
  ASSUME HI, RowIdentity, [Next]_vars, [Capture]_vars
  PROVE RowIdentity'
<1>1. CASE BeginRow
  <2>1. dpc # dpc' /\ dpc' = "start" /\ (dlab' = "reg" => chead' = Head(rq'))
        /\ UNCHANGED <<cs, crow>>
    BY <1>1 DEF BeginRow, dstate
  <2>2. Capture BY <2>1 DEF vars, clientV
  <2>. QED BY <1>1, <2>1, <2>2 DEF Capture, RowIdentity, RegStart, ParseS
<1>2. CASE BeginRead \/ EndClient
  BY <1>2 DEF BeginRead, EndClient, dstate, RowIdentity, RegStart, ParseS
<1>3. CASE Producer BY <1>3, ProducerIdentity DEF HI
<1>4. CASE ClientStep BY <1>4, ClientIdentity
<1>5. CASE Finished \/ UNCHANGED vars
  BY <1>5 DEF Finished, vars, clientV, dstate, dlocals, RowIdentity, RegStart, ParseS
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF Next, Client

THEOREM CapturedRowSpec ==
  ASSUME CP
  PROVE Spec /\ [][Capture]_vars => [](dpc = "P1344" => prow = AuthoredRow)
<1>1. Spec => []HI BY HSpec
<1>2. Init => RowIdentity BY RowIdentityInit
<1>3. HI /\ RowIdentity /\ [Next]_vars /\ [Capture]_vars => RowIdentity' BY RowIdentityStep
<1>4. Spec /\ [][Capture]_vars => []RowIdentity BY <1>1, <1>2, <1>3, PTL DEF Spec
<1>5. RowIdentity => (dpc = "P1344" => prow = AuthoredRow)
  BY DEF RowIdentity, ParseS
<1>6. [](RowIdentity => (dpc = "P1344" => prow = AuthoredRow)) BY <1>5, PTL
<1>. QED BY <1>4, <1>6, PTL
====
