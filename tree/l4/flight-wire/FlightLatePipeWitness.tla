------------------------ MODULE FlightLatePipeWitness ------------------------
\* LLP 0138 B8: the two complete schedules of LLP 0138 as scripted runs of
\* FlightRejectingXFlush. Both runs instantiate the same module with the same
\* constants: author size, demand, host result freedom and fault. A driver
\* step is a step of that module, and it also fixes the accepted rows of a
\* flush. The flush cuts come from LLP 0138 B3-B5, not from a model run. No
\* step reaches React, a writable or a client.
EXTENDS Integers, Sequences

CONSTANTS N, DA, DB, Accepting, Fault

\* The LLP 0138 B1 author and demand, over a writable that can return false.
ASSUME N = 2 /\ DA = 2 /\ DB = 1 /\ Accepting = FALSE

VARIABLES pProd, pReg, pErr, pWire, pOwed, pRx, pInst, pRootSeen, pItemsIn,
          pBuf, pWi, pClosed, pWAtE, pF, pCur, pCalls, pBind,
          lProd, lReg, lErr, lWire, lOwed, lRx, lInst, lRootSeen, lItemsIn,
          lBuf, lWi, lClosed, lWAtE, lF, lCur, lCalls, lBind,
          pc, variant

pVars == <<pProd, pReg, pErr, pWire, pOwed, pRx, pInst, pRootSeen, pItemsIn,
           pBuf, pWi, pClosed, pWAtE, pF, pCur, pCalls, pBind>>
lVars == <<lProd, lReg, lErr, lWire, lOwed, lRx, lInst, lRootSeen, lItemsIn,
           lBuf, lWi, lClosed, lWAtE, lF, lCur, lCalls, lBind>>
vars == <<pVars, lVars, pc, variant>>

P == INSTANCE FlightRejectingXFlush WITH
       prod <- pProd, reg <- pReg, err <- pErr, wire <- pWire, owed <- pOwed,
       rx <- pRx, inst <- pInst, rootSeen <- pRootSeen, itemsIn <- pItemsIn,
       buf <- pBuf, wi <- pWi, closed <- pClosed, wAtE <- pWAtE, F <- pF,
       cur <- pCur, calls <- pCalls, bind <- pBind

L == INSTANCE FlightRejectingXFlush WITH
       prod <- lProd, reg <- lReg, err <- lErr, wire <- lWire, owed <- lOwed,
       rx <- lRx, inst <- lInst, rootSeen <- lRootSeen, itemsIn <- lItemsIn,
       buf <- lBuf, wi <- lWi, closed <- lClosed, wAtE <- lWAtE, F <- lF,
       cur <- lCur, calls <- lCalls, bind <- lBind

X == P!X
Root == P!Root
E == P!E
Y1 == P!Item(1)
Y2 == P!Item(2)

\* Script steps. A flush step names the rows it appends to the wire.
Prod == <<"produce">>
Disp == <<"dispatch">>
CallA == <<"call", "A">>
CallB == <<"call", "B">>
Cut(c) == <<"flush", c>>
Demand == <<Disp, Disp, Disp, Disp, Disp, CallA, CallA, CallB>>

\* Run P (LLP 0138 B5). The first pass flushes X and the root. The flush
\* that submits E holds y1 and y2 together (variant 1) or y2 alone (variant 2).
ScriptP(v) ==
  IF v = 1
  THEN <<Cut(<<X, Root>>), Prod, Prod, Prod, Cut(<<Y1, Y2, E>>)>> \o Demand
  ELSE <<Cut(<<X, Root>>), Prod, Cut(<<Y1>>), Prod, Prod, Cut(<<Y2, E>>)>> \o Demand

\* Run L (LLP 0138 B3-B4). Everything is queued before pipe. The flush at
\* pipe stops on y1, submits E and keeps y2. The drain flush submits y2.
ScriptL == <<Prod, Prod, Prod, Cut(<<X, Root, Y1, E>>), Cut(<<Y2>>)>> \o Demand

LenP == Len(ScriptP(variant))
End == LenP + Len(ScriptL)

PStep(s) ==
  CASE s[1] = "produce" -> P!Produce
    [] s[1] = "dispatch" -> P!Dispatch
    [] s[1] = "call" -> P!Call(s[2])
    [] OTHER -> P!Flush /\ pWire' = pWire \o s[2]

LStep(s) ==
  CASE s[1] = "produce" -> L!Produce
    [] s[1] = "dispatch" -> L!Dispatch
    [] s[1] = "call" -> L!Call(s[2])
    [] OTHER -> L!Flush /\ lWire' = lWire \o s[2]

Init == P!Init /\ L!Init /\ pc = 0 /\ variant \in {1, 2}

\* Run P runs to its end first, then run L. The two runs share no variable.
Drive ==
  /\ pc < End
  /\ pc' = pc + 1
  /\ UNCHANGED variant
  /\ IF pc < LenP
     THEN PStep(ScriptP(variant)[pc + 1]) /\ UNCHANGED lVars
     ELSE LStep(ScriptL[pc - LenP + 1]) /\ UNCHANGED pVars

\* A finished script stutters, so a disabled script step is a deadlock.
Finished == pc = End /\ UNCHANGED vars

Next == Drive \/ Finished

Spec == Init /\ [][Next]_vars

\* Every driver step is a FlightRejectingXFlush step of one run, and the
\* other run stutters.
\* @ref LLP 0138#b8
Refines == [][(P!Next \/ UNCHANGED pVars) /\ (L!Next \/ UNCHANGED lVars)]_vars

\* The LLP 0136 rules hold on both runs.
\* @ref LLP 0138#b8
BaseRules ==
  /\ P!WireShape /\ P!OwedMatchesClient /\ P!Storage /\ P!ObservationLaw
  /\ P!PreservedWithoutOwed
  /\ L!WireShape /\ L!OwedMatchesClient /\ L!Storage /\ L!ObservationLaw
  /\ L!PreservedWithoutOwed

\* At the end both runs are complete: every row produced, flushed and
\* dispatched, and every call made. Then the B6 table holds.
\* @ref LLP 0138#b8
Outcomes ==
  pc = End =>
    /\ pProd = N + 1 /\ pReg = <<>> /\ pErr = <<>> /\ pRx = Len(pWire)
    /\ lProd = N + 1 /\ lReg = <<>> /\ lErr = <<>> /\ lRx = Len(lWire)
    /\ pCalls = [r \in {"A", "B"} |-> IF r = "A" THEN DA ELSE DB]
    /\ lCalls = pCalls
    /\ pWire = <<X, Root, Y1, Y2, E>> /\ lWire = <<X, Root, Y1, E, Y2>>
    /\ pOwed = 0 /\ lOwed = 1
    /\ P!Obs("A", 1) = Y1 /\ P!Obs("A", 2) = Y2 /\ P!Obs("B", 1) = Y1
    /\ L!Obs("A", 1) = Y1 /\ L!Obs("A", 2) = P!Rej /\ L!Obs("B", 1) = Y1

\* Witness only, not in a passing profile: the complete runs agree on A's
\* second call. It fails.
Agree == pc = End => P!Obs("A", 2) = L!Obs("A", 2)
=============================================================================
