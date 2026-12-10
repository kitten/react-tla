---- MODULE RootRow ----
EXTENDS RootAccount, RootFieldWrite

\* Per-row facts of one live H run (LLP 0173 B9) for the deletion product
\* in RootListProj. RP is the row premise: a row starts with tag imp or
\* reg or as a root read, and a root row or read is at the root ID. RI
\* then gives that the root statements and the parse act on the root. The
\* effect lemmas restate each client statement by its change of the wait
\* lists, the chunk status, the parse cursor and the statement.

FP == {"P6542", "P2672", "P2695", "P2357", "P2821"}
RSt == {"D1019", "D1028", "D1040", "T370", "P1237"}

RP == dpc = "start" => /\ dlab \in {"imp", "reg", "read0"}
                       /\ dlab \in {"reg", "read0"} => drid = Root

RI ==
  /\ dpc \in RSt \cup {"P1344"} \cup FP => drid = Root
  /\ dpc \in {"P1344", "P1237"} \cup FP => own = Root

---- \* Dispatch

LEMMA ClientBy ==
  ASSUME ClientStep
  PROVE  /\ dpc = "start" /\ dlab \in {"imp", "reg"} => E3745
         /\ dpc = "start" /\ dlab \in {"read0", "readP"} => D!T325
         /\ dpc = "wake" /\ rpc = "done" => WakeRet
         /\ dpc = "wake" /\ rpc # "done" => D!WakeStep
         /\ dpc = "D1019" => D!D1019
         /\ dpc = "D1028" => D!D1028
         /\ dpc = "D1040" => D!D1040
         /\ dpc = "T370" => D!T370
         /\ dpc = "P1344" => P1344
         /\ dpc = "P6542" => D!P6542
         /\ dpc = "P2672" => D!P2672
         /\ dpc = "P2695" => D!P2695
         /\ dpc = "P2821" => D!P2821
         /\ dpc = "P2357" => P2357
         /\ dpc = "P1237" => P1237
         /\ dpc \in {"start", "wake", "P1344", "P1237"} \cup RSt \cup FP
<1>1. \/ E3745 \/ D!WakeStep \/ WakeRet \/ D!D1019 \/ D!D1028 \/ D!D1040
      \/ D!T325 \/ D!T370 \/ P1344 \/ D!P6542 \/ D!P2672 \/ D!P2695 \/ D!P2821
      \/ P2357 \/ P1237
  BY DEF ClientStep
<1>2. D!WakeStep => rpc # "done"
  BY DEF D!WakeStep, D!R!L1019, D!R!L1028, D!R!L1034, D!R!L1040, D!R!L729, D!R!L2215,
         D!R!L2226, D!R!L2273, D!R!L2045, D!R!L2016
<1>. QED BY <1>1, <1>2 DEF E3745, WakeRet, D!WakeStep, D!D1019, D!D1028, D!D1040, D!T325,
            D!T370, P1344, D!P6542, D!P2672, D!P2695, D!P2821, P2357, P1237, RSt, FP

---- \* Row invariant

THEOREM RIInit == Init => RI
BY DEF Init, RI, RSt, FP

THEOREM RIStep == RA /\ RI /\ RP /\ [Next]_vars => RI'
<1>. SUFFICES ASSUME RA, RI, RP, [Next]_vars PROVE RI' OBVIOUS
<1>1. CASE Producer
  <2>1. UNCHANGED <<dpc, drid, own>> BY <1>1, ProducerFrame DEF RV, Producer, Sched, BeginWalk,
          Begin, CallerStep, EndWalk, FlushImp, FlushReg, clientV, dlocals
  <2>. QED BY <2>1 DEF RI
<1>2. CASE BeginRow \/ BeginRead \/ EndClient
  <2>1. dpc' \in {"start", "idle"} BY <1>2 DEF BeginRow, BeginRead, EndClient
  <2>. QED BY <2>1 DEF RI, RSt, FP
<1>3. CASE ClientStep
  <2>0. ClientStep BY <1>3
  <2>a. dpc = "start" /\ dlab \in {"imp", "reg"} => RI'
    <3>. SUFFICES ASSUME dpc = "start", dlab \in {"imp", "reg"} PROVE RI' OBVIOUS
    <3>1. E3745 BY <2>0, ClientBy
    <3>2. dpc' \in {"ret", "wake", "D1019"} /\ drid' = drid BY <3>1 DEF E3745
    <3>3. dpc' = "D1019" => dlab = "reg" BY <3>1 DEF E3745
    <3>4. dlab = "reg" => drid = Root BY DEF RP
    <3>. QED BY <3>2, <3>3, <3>4 DEF RI, RSt, FP
  <2>b. dpc = "start" /\ dlab \notin {"imp", "reg"} => RI'
    <3>. SUFFICES ASSUME dpc = "start", dlab \notin {"imp", "reg"} PROVE RI' OBVIOUS
    <3>0. dlab = "read0" /\ drid = Root BY DEF RP
    <3>1. D!T325 BY <2>0, <3>0, ClientBy
    <3>2. /\ dpc' \in {"T370", "P1344"} /\ drid' = drid
          /\ (dpc' = "P1344" => own' = drid)
      BY <3>1 DEF D!T325
    <3>. QED BY <3>0, <3>2 DEF RI, RSt, FP
  <2>c. dpc = "wake" => RI'
    <3>. SUFFICES ASSUME dpc = "wake" PROVE RI' OBVIOUS
    <3>1. CASE rpc = "done"
      <4>1. WakeRet BY <2>0, <3>1, ClientBy
      <4>. QED BY <4>1 DEF WakeRet, RI, RSt, FP
    <3>2. CASE rpc # "done"
      <4>1. D!WakeStep BY <2>0, <3>2, ClientBy
      <4>. QED BY <4>1 DEF D!WakeStep, RI, RSt, FP
    <3>. QED BY <3>1, <3>2
  <2>d. dpc = "D1019" => RI'
    BY <2>0, ClientBy DEF D!D1019, D!client, D!locals, RI, RSt, FP
  <2>e. dpc = "D1028" => RI'
    BY <2>0, ClientBy DEF D!D1028, RI, RSt, FP
  <2>f. dpc \in {"D1040", "T370"} => RI'
    BY <2>0, ClientBy DEF D!D1040, D!T370, D!locals, RI, RSt, FP
  <2>g. dpc = "P1344" => RI'
    BY <2>0, ClientBy DEF P1344, RI, RSt, FP
  <2>h. dpc \in FP => RI'
    <3>. SUFFICES ASSUME dpc \in FP PROVE RI' OBVIOUS
    <3>1. CASE dpc = "P6542" BY <3>1, <2>0, ClientBy DEF D!P6542, RI, RSt, FP
    <3>2. CASE dpc = "P2672" BY <3>2, <2>0, ClientBy DEF D!P2672, D!locals, RI, RSt, FP
    <3>3. CASE dpc = "P2695" BY <3>3, <2>0, ClientBy DEF D!P2695, D!locals, RI, RSt, FP
    <3>4. CASE dpc = "P2821" BY <3>4, <2>0, ClientBy DEF D!P2821, RI, RSt, FP
    <3>5. CASE dpc = "P2357" BY <3>5, <2>0, ClientBy DEF P2357, RI, RSt, FP
    <3>. QED BY <3>1, <3>2, <3>3, <3>4, <3>5 DEF FP
  <2>i. dpc = "P1237" => RI'
    <3>. SUFFICES ASSUME dpc = "P1237" PROVE RI' OBVIOUS
    <3>1. after \in {"D1040", "T370"} BY DEF RA, Parse
    <3>. QED BY <3>1, <2>0, ClientBy DEF P1237, dlocals, RI, RSt, FP
  <2>. QED BY <2>a, <2>b, <2>c, <2>d, <2>e, <2>f, <2>g, <2>h, <2>i, <2>0, ClientBy DEF RSt
<1>4. CASE Finished BY <1>4 DEF Finished, vars, clientV, dlocals, RI
<1>5. CASE UNCHANGED vars BY <1>5 DEF vars, clientV, dlocals, RI
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF Next, Client

---- \* Effects

\* Steps that move no chunk status, no wait list and no parse local.
LEMMA ProducerKeeps ==
  ASSUME Producer
  PROVE  UNCHANGED <<dpc, drid, dlab, refs, cs, own, pi, prow, rpc>>
BY DEF Producer, Sched, BeginWalk, Begin, CallerStep, EndWalk, FlushImp, FlushReg,
       clientV, dstate, dlocals, dwake

LEMMA EdgeKeeps ==
  ASSUME BeginRow \/ BeginRead \/ EndClient
  PROVE  /\ UNCHANGED <<refs, cs>>
         /\ dpc \in {"idle", "ret"} /\ dpc' \in {"idle", "start"}
BY DEF BeginRow, BeginRead, EndClient, dstate

\* The root statements, a root row entry and a root read change only the
\* root status. Only P1344 enters the parse, at its first field.
LEMMA RootKeeps ==
  ASSUME RA, RI, RP, ClientStep,
         \/ dpc \in RSt \cup {"P1344"}
         \/ dpc = "start" /\ dlab \in {"reg", "read0"}
  PROVE  /\ refs' = refs
         /\ DOMAIN cs' = DOMAIN cs
         /\ \A i \in D!Ids \ {Root} : cs'[i] = cs[i]
         /\ dpc # "P1344" => dpc' \notin FP
         /\ dpc = "P1344" => dpc' = "P6542" /\ pi' = 1 /\ prow' = prow
<1>0. Root \in D!Ids /\ DOMAIN cs = D!Ids BY IdsEnum DEF RA
<1>1. CASE dpc = "start" /\ dlab = "reg"
  <2>1. E3745 BY <1>1, ClientBy
  <2>2. drid = Root BY <1>1 DEF RP
  <2>. QED BY <1>1, <2>1, <2>2, <1>0 DEF E3745, FP
<1>2. CASE dpc = "start" /\ dlab = "read0"
  <2>1. D!T325 BY <1>2, ClientBy
  <2>2. drid = Root BY <1>2 DEF RP
  <2>. QED BY <1>2, <2>1, <2>2, <1>0 DEF D!T325, FP
<1>3. CASE dpc = "D1019" BY <1>3, ClientBy DEF D!D1019, D!client, FP
<1>4. CASE dpc = "D1028"
  <2>1. drid = Root BY <1>4 DEF RI, RSt
  <2>. QED BY <1>4, <2>1, <1>0, ClientBy DEF D!D1028, FP
<1>5. CASE dpc \in {"D1040", "T370"} BY <1>5, ClientBy DEF D!D1040, D!T370, FP
<1>7. CASE dpc = "P1344"
  <2>1. own = Root BY <1>7 DEF RI
  <2>. QED BY <1>7, <2>1, <1>0, ClientBy DEF P1344, FP
<1>8. CASE dpc = "P1237"
  <2>1. own = Root /\ after \in {"D1040", "T370"} BY <1>8 DEF RI, RA, Parse
  <2>. QED BY <1>8, <2>1, <1>0, ClientBy DEF P1237, FP
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>7, <1>8 DEF RSt

\* A wake statement other than the return changes no status or list.
LEMMA WakeKeeps ==
  ASSUME ClientStep, dpc = "wake", rpc # "done"
  PROVE  UNCHANGED <<refs, cs, drid>> /\ dpc' = "wake"
BY ClientBy DEF D!WakeStep, D!locals

\* The wake return clears the woken list and changes only the woken
\* status, now resolved or initialized, and the root status.
LEMMA RetKeeps ==
  ASSUME RA, ClientStep, dpc = "wake", rpc = "done"
  PROVE  /\ refs' = [refs EXCEPT ![drid] = <<>>]
         /\ DOMAIN cs' = D!Ids
         /\ \A i \in D!Ids \ {drid, Root} : cs'[i] = cs[i]
         /\ cs'[drid] \in {"init", "resolved"}
         /\ cs'[Root] = IF WakeRel(Root) THEN "init" ELSE cs[Root]
         /\ drid \in D!Ids \ {Root}
         /\ dpc' = "ret"
<1>1. WakeRet BY ClientBy
<1>2. drid \in D!Ids \ {Root} BY DEF RA, WakeInv
<1>. QED BY <1>1, <1>2, IdsEnum DEF WakeRet, WakeRel

\* The entry of an import row.
LEMMA ImpKeeps ==
  ASSUME ClientStep, dpc = "start", dlab = "imp"
  PROVE  /\ refs' = refs
         /\ cs[drid] = "none" => cs' = [cs EXCEPT ![drid] = "resolved"] /\ dpc' = "ret"
         /\ cs[drid] # "none" => cs' = cs /\ dpc' = "wake"
         /\ drid' = drid
BY ClientBy DEF E3745

\* The parse of one field. FK is the ID that the field reads.
FK == prow[pi][2][2]

LEMMA FieldStep ==
  ASSUME IDP, ClientStep, dpc \in FP, dpc # "P6542" => FK \in DOMAIN cs,
         pi \in Nat, Len(prow) \in Nat
  PROVE  /\ prow' = prow /\ own' = own
         /\ dpc = "P6542" /\ pi > Len(prow) => dpc' = "P1237" /\ UNCHANGED <<refs, cs, pi>>
         /\ dpc = "P6542" /\ pi <= Len(prow) /\ prow[pi][2][1] = "$"
              => dpc' = "P2672" /\ UNCHANGED <<refs, cs, pi>>
         /\ dpc = "P2672" => /\ dpc' = "P2695" /\ UNCHANGED <<refs, pi>>
                             /\ cs' = [cs EXCEPT ![FK] = IF cs[FK] = "none" THEN "pending" ELSE cs[FK]]
         /\ dpc = "P2695" => /\ UNCHANGED <<refs, pi>>
                             /\ cs[FK] \in {"resolved", "init", "pending"}
                             /\ cs[FK] = "pending" => dpc' = "P2357" /\ cs' = cs
                             /\ cs[FK] # "pending" =>
                                  /\ dpc' = "P2821" /\ DOMAIN cs' = DOMAIN cs /\ cs'[FK] = "init"
                                  /\ \A j \in DOMAIN cs \ {FK} : cs'[j] = cs[j]
         /\ dpc = "P2821" => dpc' = "P6542" /\ pi' = pi + 1 /\ UNCHANGED <<refs, cs>>
         /\ dpc = "P2357" =>
              /\ dpc' = "P6542" /\ pi' = pi + 1 /\ cs' = cs
              /\ refs' = [refs EXCEPT ![FK] = Append(@, [h |-> own, e |-> fe, s |-> prow[pi][1]])]
<1>1. CASE dpc = "P6542"
  <2>1. D!P6542 BY <1>1, ClientBy
  <2>2. prow' = prow /\ own' = own /\ refs' = refs BY <2>1 DEF D!P6542
  <2>3. pi > Len(prow) => dpc' = "P1237" /\ UNCHANGED <<cs, pi>> BY <2>1 DEF D!P6542
  <2>4. pi <= Len(prow) /\ prow[pi][2][1] = "$" => dpc' = "P2672" /\ UNCHANGED <<cs, pi>>
    <3>. SUFFICES ASSUME pi <= Len(prow), prow[pi][2][1] = "$" PROVE dpc' = "P2672" /\ UNCHANGED <<cs, pi>>
      OBVIOUS
    <3>1. ~(pi > Len(prow)) OBVIOUS
    <3>2. ~(prow[pi][2][1] = "s") /\ ~(prow[pi][2][1] = "null") /\ ~(prow[pi][2][1] = "$@") OBVIOUS
    <3>. QED BY <2>1, <3>1, <3>2 DEF D!P6542
  <2>. QED BY <1>1, <2>2, <2>3, <2>4
<1>2. CASE dpc = "P2672"
  <2>1. D!P2672 BY <1>2, ClientBy
  <2>. QED BY <1>2, <2>1 DEF D!P2672, D!locals, FK
<1>3. CASE dpc = "P2695"
  <2>1. D!P2695 BY <1>3, ClientBy
  <2>2. cs[FK] \in {"resolved", "init", "pending"} BY <1>3 DEF IDP, FK
  <2>. QED BY <1>3, <2>1, <2>2 DEF D!P2695, D!locals, FK
<1>4. CASE dpc = "P2821"
  <2>1. D!P2821 BY <1>4, ClientBy
  <2>. QED BY <1>4, <2>1 DEF D!P2821, D!client
<1>5. CASE dpc = "P2357"
  <2>1. P2357 BY <1>5, ClientBy
  <2>. QED BY <1>5, <2>1 DEF P2357, FK
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF FP
---- \* Once P1237 has committed the root

\* A later read can still arrive, and a regular row can enter D1019.
\* Neither can restart the parser: T325 needs resolved, and D1019
\* needs pending to advance. No consumed-read or unique-row premise.
Committed ==
  /\ cs[Root] \in {"blocked", "init"}
  /\ dpc \in {"idle", "start", "ret", "wake", "D1019", "D1040", "T370"}

THEOREM CommitSeeds ==
  ASSUME RA, RI, ClientStep, dpc = "P1237"
  PROVE Committed'
<1>1. P1237 BY ClientBy
<1>2. own = Root /\ cs[Root] = "blocked" /\ after \in {"D1040", "T370"}
  BY DEF RA, RI, Parse, RSt
<1>3. Root \in DOMAIN cs BY IdsEnum DEF RA
<1>. QED BY <1>1, <1>2, <1>3 DEF P1237, Committed

THEOREM CommittedClient ==
  ASSUME RA, RI, RP, IDP, Committed, ClientStep
  PROVE Committed' /\ (~(dpc = "wake" /\ rpc = "done") => UNCHANGED obj)
<1>1. CASE dpc = "start" /\ dlab = "imp"
  <2>1. drid \in D!Ids \ {Root} BY <1>1 DEF IDP
  <2>2. E3745 BY <1>1, ClientBy
  <2>3. Root \in DOMAIN cs BY IdsEnum DEF RA
  <2>. QED BY <1>1, <2>1, <2>2, <2>3 DEF E3745, Committed
<1>2. CASE dpc = "start" /\ dlab = "reg"
  <2>1. drid = Root BY <1>2 DEF RP
  <2>2. E3745 BY <1>2, ClientBy
  <2>. QED BY <1>2, <2>1, <2>2 DEF E3745, Committed
<1>3. CASE dpc = "start" /\ dlab = "read0"
  <2>1. drid = Root BY <1>3 DEF RP
  <2>2. D!T325 BY <1>3, ClientBy
  <2>. QED BY <1>3, <2>1, <2>2 DEF D!T325, Committed
<1>4. CASE dpc = "D1019"
  <2>1. drid = Root BY <1>4 DEF RI, RSt
  <2>2. D!D1019 BY <1>4, ClientBy
  <2>. QED BY <2>1, <2>2 DEF D!D1019, Committed
<1>5. CASE dpc \in {"D1040", "T370"}
  <2>1. D!D1040 \/ D!T370 BY <1>5, ClientBy
  <2>. QED BY <2>1 DEF D!D1040, D!T370, Committed
<1>6. CASE dpc = "wake" /\ rpc # "done"
  <2>1. D!WakeStep BY <1>6, ClientBy
  <2>2. UNCHANGED cs /\ dpc' = "wake" BY <1>6, WakeKeeps
  <2>. QED BY <2>1, <2>2 DEF D!WakeStep, Committed
<1>7. CASE dpc = "wake" /\ rpc = "done"
  BY <1>7, RetKeeps DEF Committed
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6, <1>7 DEF Committed, RP, ClientStep

THEOREM CommittedNonClient ==
  ASSUME Committed, Producer \/ BeginRow \/ BeginRead \/ EndClient \/ UNCHANGED vars
  PROVE Committed' /\ UNCHANGED obj
<1>1. CASE Producer
  BY <1>1, ProducerKeeps DEF Committed, Producer, Sched, BeginWalk, Begin, CallerStep,
    EndWalk, FlushImp, FlushReg, clientV, dstate
<1>2. CASE BeginRow \/ BeginRead \/ EndClient
  BY <1>2, EdgeKeeps DEF BeginRow, BeginRead, EndClient, dstate, Committed
<1>3. CASE UNCHANGED vars
  BY <1>3 DEF vars, clientV, dstate, Committed
<1>. QED BY <1>1, <1>2, <1>3

====
