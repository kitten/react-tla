---- MODULE RootCloseSync ----
EXTENDS FlightScalarRunWake, TLAPS

\* The raw task completes at E7821. The schedule commits that status
\* only at EndWalk. A field return can advance rcur past NF, so the
\* return must use the saved cursor, not the live cursor.
WalkSync ==
  /\ ph = "walk" => rs # "done"
  /\ IF cpc = "idle" THEN (rdone <=> rs = "done")
     ELSE /\ lab = "walk" /\ ph = "walk"
          /\ (rdone <=> (cpc = "ret" /\ ck.rcur > NF))
          /\ cpc # "ret" => rcur = ck.rcur
          /\ cpc \in {"sym", "R3686"} => ~(ck.rcur > NF)
          /\ cpc \in {"E7687", "E7821"} => ck.rcur > NF

LEMMA SyncInit == Init => WalkSync
BY DEF Init, S!Start, WalkSync

LEMMA SchedStatus ==
  ASSUME Sched
  PROVE /\ (rs' = "done" <=> rs = "done")
        /\ ph' = "walk" => ph = "walk" \/ rs' # "done"
<1>1. \/ S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac \/ S!RunOpen \/ S!Pipe \/ S!Drain
      \/ S!RetryRoot \/ S!EndRetry \/ S!ImpDone \/ S!RegDone \/ S!FlushEnd
  BY DEF Sched
<1>2. CASE S!RetryRoot
  BY <1>2 DEF S!RetryRoot
<1>3. CASE S!RunFirst \/ S!RunWorkMic \/ S!RunWorkMac \/ S!RunOpen
              \/ S!Pipe \/ S!Drain
  BY <1>3 DEF S!RunFirst, S!RunWorkMic, S!RunWorkMac, S!RunOpen, S!Snapshot,
              S!Pipe, S!Drain, S!Flow
<1>4. CASE S!EndRetry \/ S!ImpDone \/ S!RegDone \/ S!FlushEnd
  BY <1>4 DEF S!EndRetry, S!ImpDone, S!RegDone, S!FlushEnd
<1>. QED BY <1>1, <1>2, <1>3, <1>4

LEMMA CallerSync ==
  ASSUME NF \in Nat, WalkSync, CallerStep
  PROVE WalkSync'
<1>0. /\ cpc \notin {"idle", "ret"}
      /\ UNCHANGED <<lab, ph, rs, ck>>
      /\ \/ C!R3668 \/ C!R3686 \/ C!E7687 \/ C!E7821 \/ C!SymStep \/ C!SymRet
  BY DEF CallerStep, schedV, joinV, C!R3668, C!R3686, C!E7687, C!E7821,
         C!SymStep, C!callerVars, C!SymRet
<1>1. CASE C!R3668
  <2>1. UNCHANGED <<rdone, rcur>> BY ONLY <1>1 DEF C!R3668
  <2>2. NF + 0 = NF OBVIOUS
  <2>3. CASE rcur > NF + 0
    <3>1. cpc' = "E7687" BY ONLY <1>1, <2>3 DEF C!R3668
    <3>2. rcur > NF BY ONLY <2>2, <2>3
    <3>. QED BY ONLY <1>0, <2>1, <3>1, <3>2, WalkSync DEF WalkSync
  <2>4. CASE ~(rcur > NF + 0)
    <3>1. cpc' \in {"T3468", "sym", "R3686"}
      BY ONLY <1>1, <2>4 DEF C!R3668, C!Enter
    <3>2. ~(rcur > NF) BY ONLY <2>2, <2>4
    <3>. QED BY ONLY <1>0, <2>1, <3>1, <3>2, WalkSync DEF WalkSync
  <2>. QED BY <2>3, <2>4
<1>2. CASE C!R3686
  BY <1>0, <1>2 DEF C!R3686, WalkSync
<1>3. CASE C!E7687
  BY <1>0, <1>3 DEF C!E7687, WalkSync
<1>4. CASE C!E7821
  BY <1>0, <1>4 DEF C!E7821, WalkSync
<1>5. CASE C!SymStep
  BY <1>0, <1>5 DEF C!SymStep, C!callerVars, WalkSync
<1>6. CASE C!SymRet
  BY <1>0, <1>6 DEF C!SymRet, WalkSync
<1>. QED BY <1>0, <1>1, <1>2, <1>3, <1>4, <1>5, <1>6

LEMMA ReturnSync ==
  ASSUME WalkSync, EndWalk
  PROVE WalkSync'
BY DEF WalkSync, EndWalk

LEMMA SyncStep ==
  ASSUME NF \in Nat, WalkSync, [Next]_vars
  PROVE WalkSync'
<1>1. CASE CallerStep BY <1>1, CallerSync
<1>2. CASE EndWalk BY <1>2, ReturnSync
<1>3. CASE BeginWalk
  BY <1>3 DEF WalkSync, BeginWalk, Begin, Snap, schedV
<1>4. CASE Sched
  <2>1. cpc = "idle" /\ UNCHANGED <<cpc, rdone>> BY <1>4 DEF Sched, callerV
  <2>. QED BY <1>4, <2>1, SchedStatus DEF WalkSync
<1>5. CASE FlushImp \/ FlushReg
  <2>1. cpc = "idle" /\ UNCHANGED <<cpc, rdone, rs>> /\ ph' # "walk"
    BY <1>5 DEF FlushImp, FlushReg
  <2>. QED BY <2>1 DEF WalkSync
<1>6. CASE Client \/ BeginRead \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<lab, cpc, rdone, rs, ph, ck, rcur>>
    BY <1>6 DEF Client, BeginRow, ClientStep, EndClient, BeginRead, Finished,
                callerV, schedV, joinV, vars
  <2>. QED BY <2>1 DEF WalkSync
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5, <1>6 DEF Next, Producer

\* NF's type is already part of H's constant assumptions.
THEOREM WalkSyncSpec ==
  ASSUME NF \in Nat
  PROVE Spec => []WalkSync
BY SyncInit, SyncStep, PTL DEF Spec

IdleSync == cpc = "idle" => (rdone <=> rs = "done")

THEOREM IdleSyncSpec ==
  ASSUME NF \in Nat
  PROVE Spec => []IdleSync
<1>1. WalkSync => IdleSync BY DEF WalkSync, IdleSync
<1>. QED BY <1>1, WalkSyncSpec, PTL

\* Discharges the root-status premise of RootCloseCount!LiveCloseIdleCount
\* on live runs, independently of its projected pending equation.
THEOREM FlushEndSync ==
  ASSUME NF \in Nat
  PROVE Spec => [][(Sched /\ S!FlushEnd) => (rdone <=> rs = "done")]_vars
<1>1. IdleSync => ((Sched /\ S!FlushEnd) => (rdone <=> rs = "done"))
  BY DEF IdleSync, Sched
<1>. QED BY <1>1, IdleSyncSpec, PTL
====
