--------------------- MODULE FlightReturnSplitCertificate ---------------------
\* LLP 0152 B11: the certificate of FlightReturnCertificate with the split
\* consumer of LLP 0153 B11. A call of next() and the attachment of a resolve
\* handler to its cell are separate steps. Calls run in ordinal order.
\* Attachments run later, on any called cell, in any order. A row that
\* resolves a reserved cell initializes it only when the cell has a resolve
\* handler. A then with no resolve handler on a pending cell, and a later
\* then on a marked or initialized cell, are stutters. The terminal value is
\* the scalar r of chunk U: its initialization reads chunk U and makes no
\* object. A handler is a flag: callback delivery is not modelled. The
\* producer and the transport are those of FlightReturnCertificate.
\* The cfg checks the split certificate for four items and two record sites.
\* R-108 records the checked bound. The general extension remains open.
EXTENDS FlightReturnCertificate

NoHandler == [st |-> "pending", refs |-> {}, rec |-> 0, val |-> 0, lis |-> FALSE]

\* next() for an item ordinal: a pending cell with no handler past the write
\* index, or the written cell as it is.
SDemand ==
  /\ ri < NItems
  /\ cells' = IF ri < Len(cells) THEN cells ELSE Append(cells, NoHandler)
  /\ ri' = ri + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, wi, objs, bad, tc, wch>>

\* next() for the terminal ordinal, after the item calls.
SDemandDone ==
  /\ ri = NItems
  /\ tc' = IF tc.st = "none" THEN [st |-> "pending", rec |-> 0, lis |-> FALSE] ELSE tc
  /\ ri' = NItems + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, cells, wi, objs, bad, wch>>

\* A then on the called item cell c: with a resolve handler it marks a
\* pending cell; any first then initializes a resolved record cell to a new
\* object.
SAttach(c) ==
  /\ c <= ri /\ c <= Len(cells)
  /\ CASE cells[c].st = "pending" /\ ~cells[c].lis ->
            /\ cells' = [cells EXCEPT ![c].lis = TRUE]
            /\ UNCHANGED <<objs, bad>>
       [] cells[c].st = "resolved" ->
            /\ cells' = [cells EXCEPT ![c] = InitCell(@)]
            /\ objs' = objs + 1
            /\ bad' = (bad \/ ~Ready(cells[c].refs))
       [] OTHER -> FALSE
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, wi, ri, tc, wch>>

\* A then on the called terminal cell: with a resolve handler it marks the
\* pending cell; any first then initializes the resolved cell, reading
\* chunk U.
SAttachDone ==
  /\ ri = NItems + 1
  /\ CASE tc.st = "pending" /\ ~tc.lis ->
            /\ tc' = [tc EXCEPT !.lis = TRUE]
            /\ UNCHANGED wch
       [] tc.st = "resolved" ->
            /\ tc' = [tc EXCEPT !.st = "init"]
            /\ wch' = Settle(wch)
       [] OTHER -> FALSE
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, cells, wi, ri, objs, bad>>

\* A yield row: a reserved cell with a handler initializes at once; a
\* reserved cell with no handler, or a new cell, is resolved.
SReadY ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "Y"
  /\ LET r == wire[rd + 1] IN
       IF wi < Len(cells) /\ cells[wi + 1].lis
         THEN /\ cells' = [cells EXCEPT ![wi + 1] =
                             InitCell([@ EXCEPT !.refs = r.refs, !.rec = r.job])]
              /\ objs' = objs + 1
              /\ bad' = (bad \/ ~Ready(r.refs))
       ELSE IF wi < Len(cells)
         THEN /\ cells' = [cells EXCEPT ![wi + 1].st = "resolved", ![wi + 1].refs = r.refs,
                                        ![wi + 1].rec = r.job]
              /\ UNCHANGED <<objs, bad>>
         ELSE /\ cells' = Append(cells, [st |-> "resolved", refs |-> r.refs, rec |-> r.job,
                                          val |-> 0, lis |-> FALSE])
              /\ UNCHANGED <<objs, bad>>
  /\ wi' = wi + 1 /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, ri, tc, wch>>

\* close("$U"): a reserved terminal cell with a handler initializes at once
\* and reads chunk U; otherwise the terminal cell is resolved.
SReadC ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "C"
  /\ IF tc.st = "pending" /\ tc.lis
       THEN /\ tc' = [st |-> "init", rec |-> wire[rd + 1].job, lis |-> TRUE]
            /\ wch' = Settle(wch)
       ELSE /\ tc' = [st |-> "resolved", rec |-> wire[rd + 1].job, lis |-> FALSE]
            /\ UNCHANGED wch
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, objs, bad>>

SRead ==
  \/ rd < Len(wire) /\ wire[rd + 1].k \notin {"W", "C", "Y"} /\ Read /\ UNCHANGED wch
  \/ SReadY
  \/ ReadW
  \/ SReadC

SAttachAny == SAttachDone \/ \E c \in 1 .. NItems : SAttach(c)
SNext == RYield \/ RReturn \/ RFlush \/ SRead \/ SDemand \/ SDemandDone \/ SAttachAny
SSpec == RInit /\ [][SNext]_rvars

\* Three separate obligations. Transport: the producer, the flush and the
\* client reads. Calls: every next() through the terminal ordinal. Handlers:
\* a resolve handler on every called cell.
STransport == WF_rvars(RYield) /\ WF_rvars(RReturn) /\ WF_rvars(RFlush) /\ WF_rvars(SRead)
SCalls == WF_rvars(SDemand) /\ WF_rvars(SDemandDone)
SHandlers == WF_rvars(SAttachDone) /\ \A c \in 1 .. NItems : WF_rvars(SAttach(c))
STransportSpec == SSpec /\ STransport
SCallSpec == SSpec /\ STransport /\ SCalls
SHandlerSpec == SSpec /\ STransport /\ SHandlers
SUntransportedSpec == SSpec /\ SCalls /\ SHandlers
SFullSpec == SSpec /\ STransport /\ SCalls /\ SHandlers

(* The item cells run to the larger of the write index and the item calls.
   A cell past the write index was called and is pending. A written cell
   past the calls has no handler. A written record cell is initialized
   when it has a handler, and resolved with no handler otherwise. A
   written text cell is initialized.
   @ref LLP 0152#b11 *)
SReservation ==
  /\ Len(cells) = (IF wi > ItemRi THEN wi ELSE ItemRi)
  /\ \A c \in 1 .. Len(cells) :
       /\ c > wi => cells[c].st = "pending" /\ c <= ri
       /\ c <= wi /\ c > ri => ~cells[c].lis /\ cells[c].st = (IF IsRec(c) THEN "resolved" ELSE "init")
       /\ c <= wi /\ ~IsRec(c) => cells[c].st = "init"
       /\ c <= wi /\ IsRec(c) => cells[c].st \in {"resolved", "init"}
       /\ c <= wi /\ cells[c].lis => cells[c].st = "init"

(* The terminal cell follows from the dispatch of C, the terminal call and
   its handler. Before the call and C it does not exist. A call before C
   reserves it, pending, with or without a handler. At C a handler
   initializes it at once. With no handler it is resolved until a then.
   The server completion is not a condition.
   @ref LLP 0152#b11 *)
SDoneCell ==
  /\ ri <= NItems + 1
  /\ tc.st \in CASE ~CRead /\ ri <= NItems -> {"none"}
                 [] ~CRead /\ ri > NItems -> {"pending"}
                 [] CRead /\ ri <= NItems -> {"resolved"}
                 [] OTHER -> {"resolved", "init"}
  /\ CRead /\ tc.lis => tc.st = "init"
  /\ tc.st \in {"none", "resolved"} => ~tc.lis
  /\ CRead => tc.rec = NItems + 1 /\ wi = NItems
  /\ ~CRead => tc.rec = 0

(* Chunk U is read only when the terminal cell initializes, and then it is
   there, for every order of calls and handlers: WriterReady of LLP 0152 B4.
   @ref LLP 0152#b11 *)
SWriterReady == WriterReady

(* Every definition is initialized once, and every record cell finds each
   definition it reads initialized, in every order.
   @ref LLP 0152#b11 *)
SDefsReady == DefsReady

(* Each cell holds the item of its ordinal, and the record cell objects are
   distinct, in every order of handlers. It reads only the item cells: that
   the terminal value makes no object is the frame of SReadC and SAttachDone.
   @ref LLP 0152#b11 *)
SCellIdentity == CellIdentity

\* The step reads the next accepted row, of kind k.
RowStep(k) == rd < Len(wire) /\ wire[rd + 1].k = k /\ rd' = rd + 1
\* A step that keeps the listener rule of the rows: a reserved record cell
\* leaves pending only in the step that reads the yield row of its own item,
\* at the write index; the reserved terminal cell only in the step that
\* reads C.
ListenerStep ==
  /\ \A c \in 1 .. Len(cells) :
       IsRec(c) /\ cells[c].st = "pending" /\ cells'[c].st # "pending" =>
         /\ RowStep("Y") /\ wire[rd + 1].job = c /\ c = wi + 1
         /\ (cells'[c].st = "init") = cells[c].lis
  /\ tc.st = "pending" /\ tc'.st # "pending" =>
       /\ RowStep("C")
       /\ (tc'.st = "init") = tc.lis

(* A reserved record cell leaves pending only in the step that reads the
   yield row of its item, and the terminal cell only in the step that reads
   C. Then it is initialized exactly when it has a resolve listener.
   @ref LLP 0152#b11 *)
SListenerLaw == [][ListenerStep]_rvars

(* With the transport, call and handler obligations: every item cell, the
   terminal cell and chunk U initialize and the debt reaches zero.
   @ref LLP 0152#b11
   @ref LLP 0152#b14 *)
STerminates == RTerminates

(* Under the transport obligation alone, with no call or handler: every row
   is read and chunk U and every item cell exist.
   @ref LLP 0152#b11 *)
SDrained == RDrained
=============================================================================
