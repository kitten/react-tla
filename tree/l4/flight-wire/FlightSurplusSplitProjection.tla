----------------------- MODULE FlightSurplusSplitProjection -----------------------
\* LLP 0155 B14: the projection of a surplus composition over
\* FlightRecordReturnDemand (LLPs 0153 and 0154) onto the split certificate
\* of LLP 0153 B11. The producer and transport part is the mapping of QS.
\* The cells are those of the item ordinals and of the terminal ordinal, by
\* program ordinal. The projection forgets the calls past NItems + 1, the
\* cells past the terminal cell, the fast path, the close loop, the wakes
\* and the owed index move. The write index is the count of dispatched item
\* rows, so a wake that still owes its index move maps to the state after
\* its row. The objects are those of the record item cells and of chunk U,
\* renumbered in creation order. A pass covers only the finite profiles.
EXTENDS FlightSurplusRecordRelation

\* The producer and transport part of the mapping of QS. A composition
\* keeps it in pv and sets pv to PVal in every state, so pv adds no state
\* and the checker computes the mapping once a state.
VARIABLE pv
PVal == <<YIt, YNid, YDebt, YDd, YQ, YWire, YClosed>>

\* The objects that the split certificate counts: those of the initialized
\* record item cells and of chunk U. Text items, extras, fast-path sites and
\* the result object of the terminal cell are not certificate objects.
ItemCells == 1 .. Min(Len(qbuf), NItems)
CertObjs == {qbuf[c].obj : c \in {c \in ItemCells : IsRec(c) /\ qbuf[c].st = "init"}}
              \cup (IF qwobj = 0 THEN {} ELSE {qwobj})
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
PXch == [d \in RetIdSet |-> IF d \in qdefs THEN "init" ELSE "none"]
\* The dispatched item rows: the write index with any owed move made.
PWi == Len(SelectSeq(CRows(dec), LAMBDA r : r.k \in {"V", "Y"}))
\* The program ordinal, cut at the terminal ordinal. Not the cursor.
PRi == Min(Len(qsites), NItems + 1)

PS == INSTANCE FlightRecordReturnSplitCertificate WITH
        it <- pv[1], nid <- pv[2], debt <- pv[3], dd <- pv[4], q <- pv[5],
        wire <- pv[6], closed <- pv[7], rd <- Len(dec), chunk <- PChunk,
        cells <- PCells, wi <- PWi, ri <- PRi, objs <- Cardinality(CertObjs), bad <- qbad,
        tc <- PDone, wch <- qwst, wrefs <- qwrefs, xch <- PXch,
        tval <- IF qwobj = 0 THEN 0 ELSE Rank(qwobj)
=============================================================================
