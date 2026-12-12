------------------------ MODULE FlightReturnCertificate ------------------------
\* LLP 0152: the certificate of FlightYieldCertificate with a return r of
\* Rscalar (LLP 0145) in place of undefined. The done job reserves the next
\* ID U = 2 + PTotal for the outline task and adds its unit, pushes the writer
\* row at U and then C, whose payload refers to U. It writes no dedupe entry.
\* The client keeps the writer chunk. Only the terminal cell reads it, when
\* the terminal cell initializes. Here `closed` is the server completion: the
\* debt reaches zero when C is accepted. The actual close of the writable is
\* a separate step of FlightReturnDemand.
\* RDoneCell and RTerminates are checked for four items and two record sites.
\* LLP 0152 gives source guidance. R-109 records the checked bound.
EXTENDS FlightYieldCertificate

VARIABLE
  wch \* client chunk of ID U: "none", "resolved", "init", or "missing" when
      \* the terminal cell initialized without it
rvars == <<vars, wch>>

U == 2 + PTotal

RInit == Init /\ wch = "none"

\* The done reaction: outlineModel takes nextChunkId and a pending unit, its
\* retry pushes the writer row, then the reaction pushes C. One job.
RReturn ==
  /\ it = NItems + 1
  /\ q' = q \o <<Row(nid, "W", {}, it, 1), Row(S, "C", {nid}, it, 1)>>
  /\ nid' = nid + 1
  /\ debt' = debt + 1
  /\ it' = it + 1
  /\ UNCHANGED <<dd, wire, closed, rd, chunk, cells, wi, ri, objs, bad, tc, wch>>

\* Initialize the terminal cell: parse "$U" and read chunk U.
Settle(w) == IF w \in {"resolved", "init"} THEN "init" ELSE "missing"

\* The writer row makes a new resolved chunk with no listener.
ReadW ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "W"
  /\ wch' = IF wch = "none" THEN "resolved" ELSE wch
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, objs, bad, tc>>

\* close("$U"): the terminal cell at the write index, a new resolved cell, or
\* the reserved cell, which its waiting reader initializes at once.
ReadC ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "C"
  /\ IF tc.st = "pending"
       THEN /\ tc' = [st |-> "init", rec |-> wire[rd + 1].job, lis |-> TRUE]
            /\ wch' = Settle(wch)
       ELSE /\ tc' = [st |-> "resolved", rec |-> wire[rd + 1].job, lis |-> FALSE]
            /\ UNCHANGED wch
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, objs, bad>>

RRead ==
  \/ rd < Len(wire) /\ wire[rd + 1].k \notin {"W", "C"} /\ Read /\ UNCHANGED wch
  \/ ReadW
  \/ ReadC

\* The terminal call: it reserves the terminal cell before C, or initializes
\* the resolved cell, reading chunk U.
RDemandDone ==
  /\ ri = NItems
  /\ IF tc.st = "resolved"
       THEN tc' = [tc EXCEPT !.st = "init"] /\ wch' = Settle(wch)
       ELSE tc' = [st |-> "pending", rec |-> 0, lis |-> TRUE] /\ UNCHANGED wch
  /\ ri' = NItems + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, cells, wi, objs, bad>>

RYield == Yield /\ UNCHANGED wch
RFlush == Flush /\ UNCHANGED wch
RDemand == Demand /\ UNCHANGED wch

RNext == RYield \/ RReturn \/ RFlush \/ RRead \/ RDemand \/ RDemandDone
RSpec == RInit /\ [][RNext]_rvars
\* Service of the producer, the transport and the client, without demand.
RProducerFair == RSpec /\ WF_rvars(RYield) /\ WF_rvars(RReturn) /\ WF_rvars(RFlush)
  /\ WF_rvars(RRead)
RFairSpec == RProducerFair /\ WF_rvars(RDemand)
RDoneFairSpec == RFairSpec /\ WF_rvars(RDemandDone)

Writers == SelectSeq(Pushed, LAMBDA r : r.k = "W")
WRead == \E j \in 1 .. rd : wire[j].k = "W"

(* Before each item job nextChunkId is 2 plus the long fields of the earlier
   records, and after the done job it is U + 1. The definitions have the IDs
   2 .. 1 + PTotal in push order. The writer row is the only row at U, after
   every definition. No job writes a dedupe entry.
   @ref LLP 0152#b3 *)
RIdsMonotone ==
  /\ dd = {0}
  /\ nid = 2 + PBefore(it) + (IF it > NItems + 1 THEN 1 ELSE 0)
  /\ \A j \in 1 .. Len(Defs) : Defs[j].id = 1 + j
  /\ nid = 2 + Len(Defs) + Len(Writers)
  /\ \A j \in 1 .. Len(Pushed) : (Pushed[j].id = U) = (Pushed[j].k = "W")
  /\ Len(Writers) <= 1

(* C directly follows the writer row in push order, and its payload refers to
   exactly the writer ID. No other row refers to U.
   @ref LLP 0152#b3 *)
ReturnRefs ==
  \A j \in 1 .. Len(Pushed) :
    /\ Pushed[j].k = "C" => j > 1 /\ Pushed[j - 1].k = "W" /\ Pushed[j].refs = {U}
    /\ U \in Pushed[j].refs => Pushed[j].k = "C"

(* The client reads the writer row before C. Chunk U is read only when the
   terminal cell initializes, and then it is there: the terminal cell is
   initialized, to {done: true, value: r}, exactly when chunk U is.
   @ref LLP 0152#b4 *)
WriterReady ==
  /\ wch # "missing"
  /\ (tc.st = "init") = (wch = "init")
  /\ CRead => WRead
  /\ wch # "none" => WRead

(* The debt is the queued units plus the stop unit until C is pushed. The
   writer unit is the unit of the writer row. The completion comes only after
   C, with nothing queued.
   @ref LLP 0152#b3 *)
RDebit == Debit

(* The terminal cell follows from the dispatch of C and the terminal call
   alone, as in LLP 0151 B13. The server completion is not a condition.
   @ref LLP 0152#b4 *)
RDoneCell == DoneCell

(* With service and demand through the terminal ordinal, every item cell,
   the terminal cell and chunk U initialize and the debt reaches zero.
   @ref LLP 0152#b7 *)
RTerminates ==
  <>(closed /\ rd = Len(wire) /\ ri = NItems + 1 /\ tc.st = "init" /\ wch = "init"
     /\ \A c \in 1 .. NItems : cells[c].st = "init")

\* Without the terminal call: every row is read and chunk U waits, resolved.
RDrained ==
  <>(closed /\ rd = Len(wire) /\ wch \in {"resolved", "init"} /\ Len(cells) = NItems
     /\ \A c \in 1 .. NItems : cells[c].st \in {"resolved", "init"})
=============================================================================
