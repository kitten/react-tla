-------------------------- MODULE FlightSurplusReturnSplit --------------------------
\* LLP 0155 B17: the plain-writer composition of LLP 0155 B11, with pv,
\* under a projection onto the split certificate of LLP 0152 B11, the
\* analogue of FlightSurplusSplitProjection. The producer and transport part
\* is the mapping of RD of LLP 0152 B6. The cells are those of the item
\* ordinals and of the terminal ordinal, by program ordinal. The projection
\* forgets the calls past NItems + 1, the cells past the terminal cell, the
\* fast path, the close loop, the wakes and the owed index move. The word
\* has no return definition and the plain writer makes no object, so the
\* certificate objects are those of the record item cells, renumbered in
\* creation order. FlightSurplusReturn does not change. A pass covers only
\* the finite profiles.
EXTENDS FlightSurplusReturn

\* The producer and transport part of the mapping of RD. pv is PVal in every
\* state, so it adds no state and the checker computes it once a state.
VARIABLE pv
PVal == <<YIt, YNid, YDebt, YQ, YWire, YClosed>>

\* The objects that the split certificate counts: those of the initialized
\* record item cells. Text items, extras, fast-path sites and the result
\* object of the terminal cell are not certificate objects.
ItemCells == 1 .. Min(Len(qbuf), NItems)
CertObjs == {qbuf[c].obj : c \in {c \in ItemCells : IsRec(c) /\ qbuf[c].st = "init"}}
Rank(o) == Cardinality({x \in CertObjs : x <= o})
PCells == [c \in ItemCells |->
             [st |-> qbuf[c].st, refs |-> qbuf[c].row.refs, rec |-> qbuf[c].row.job,
              val |-> IF IsRec(c) /\ qbuf[c].st = "init" THEN Rank(qbuf[c].obj) ELSE 0,
              lis |-> qbuf[c].lis]]
\* The cell of the terminal ordinal: the reservation of call NItems + 1 or
\* the write of C, at index NItems (SharpCursor of LLP 0155 B10).
TCell == NItems + 1
PDone == IF Len(qbuf) >= TCell
           THEN [st |-> qbuf[TCell].st, rec |-> qbuf[TCell].row.job, lis |-> qbuf[TCell].lis]
           ELSE [st |-> "none", rec |-> 0, lis |-> FALSE]
PChunk == [d \in 2 .. MaxId |-> IF d \in qdefs THEN "init" ELSE "none"]
\* The dispatched item rows: the write index with any owed move made.
PWi == Len(SelectSeq(CRows(dec), LAMBDA r : r.k \in {"V", "Y"}))
\* The program ordinal, cut at the terminal ordinal. Not the cursor.
PRi == Min(Len(qsites), NItems + 1)

PS == INSTANCE FlightReturnSplitCertificate WITH
        it <- pv[1], nid <- pv[2], debt <- pv[3], dd <- {0}, q <- pv[4], wire <- pv[5],
        closed <- pv[6], rd <- Len(dec), chunk <- PChunk, cells <- PCells, wi <- PWi,
        ri <- PRi, objs <- Cardinality(CertObjs), bad <- qbad, tc <- PDone, wch <- qwst

PInit == CInit /\ pv = PVal
PNext == CNext /\ pv' = PVal'
PSpec == PInit /\ [][PNext]_<<zvars, pv>>

\* pv is a function of zvars, so fairness on zvars is fairness of the step.
PW(Stp) == WF_zvars(Stp)
\* Transport: the Service steps of FlightReturnDemand, lifted.
PService ==
  /\ PW(CLift(StartRender)) /\ PW(CLift(Call)) /\ PW(CLift(RootRow)) /\ PW(CLift(Push))
  /\ PW(CLift(Pipe /\ ~InJob)) /\ PW(CLift(Begin /\ ~InJob)) /\ PW(CLift(HintEntry))
  /\ PW(CLift(HintDone)) /\ PW(CLift(RegEntry)) /\ PW(CLift(RegDone)) /\ PW(CLift(End))
  /\ PW(CLift(Drain /\ ~InJob)) /\ PW(CLift(Read))
\* The controller: every wake ends and every turn of the close loop runs.
PClient == PW(SC!QLoop /\ UNCHANGED dvars) /\ PW(SC!QEndWake /\ UNCHANGED dvars)
\* Calls: next() through the terminal ordinal. No surplus call is owed.
PCalls == PW(SC!QCall /\ Len(qsites) <= NItems /\ UNCHANGED dvars)
\* Attachments: a then on the cell of each call through the terminal
\* ordinal. No then on a surplus site is owed.
PThens == \A k \in 1 .. NItems + 1 : PW(k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED dvars)
PFairSpec == PSpec /\ PService /\ PClient /\ PCalls /\ PThens

(* Under the projection, every behaviour of the plain-writer composition is
   a behaviour of the split certificate SSpec of LLP 0152 B11.
   @ref LLP 0155#b17 *)
SplitRefines == PS!SSpec

(* The listener rule of the rows, ListenerStep of SListenerLaw of LLP 0152
   B11, holds on the projection of every step.
   @ref LLP 0155#b17 *)
SplitListener == [][PS!ListenerStep]_<<zvars, pv>>

(* The five split invariants of LLP 0152 B11 hold on the projection.
   @ref LLP 0155#b17 *)
SplitLaws ==
  /\ PS!SReservation /\ PS!SDoneCell /\ PS!SWriterReady /\ PS!SDefsReady
  /\ PS!SCellIdentity

(* Under the transport, controller, call and attachment obligations of the
   composition: STerminates of LLP 0152 B11 on the projection.
   @ref LLP 0155#b17 *)
SplitTerminates == PS!STerminates
=============================================================================
