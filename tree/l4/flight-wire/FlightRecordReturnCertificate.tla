--------------------- MODULE FlightRecordReturnCertificate ---------------------
\* LLP 0153: the certificate of FlightYieldCertificate with a distinct fresh
\* flat record return r in place of undefined. r has scalar fields and RetP
\* long text fields. The done job reserves U = 2 + PTotal for the outline task
\* and adds its unit, writes the dedupe entry of r, then the field walk
\* reserves U + 1 .. U + RetP, one text pair each, in field order. It pushes
\* those pairs, the writer row at U, which refers to them, and C, which refers
\* to U. The client keeps the writer chunk and the return definition chunks.
\* Only the terminal cell reads chunk U, and chunk U reads the definitions,
\* when the terminal cell initializes; that makes one new object. Here
\* `closed` is the server completion, as in FlightReturnCertificate.
\* QDoneCell and QTerminates are checked at the two four-item profiles.
\* LLP 0153 and LLP 0154 gives source guidance. R-109 records the checked bound.
\* With RetText, r is a long text string of LLP 0154 instead: no dedupe entry,
\* one text pair at U + 1, the writer row at U refers to it, and the terminal
\* value is that text, so no object is made.
EXTENDS FlightYieldCertificate

CONSTANTS
  RetP,   \* long text fields of r; 0 is a record of scalar fields only
  RetText \* r is a long text string (LLP 0154), not a record
ASSUME RetP \in Nat /\ RetText \in BOOLEAN /\ (RetText => RetP = 1)

U == 2 + PTotal
RetIds == {U + j : j \in 1 .. RetP}
RObj == NItems + 1 \* the dedupe key of r, and the job of the done job
\* The dedupe map after the done job: a string gets no entry.
RetDd == IF RetText THEN {0} ELSE {0, RObj}

VARIABLES
  wch,   \* client chunk U: "none", "resolved", "init", or "missing" when the
         \* terminal cell initialized without it
  wrefs, \* the IDs that the JSON of chunk U refers to, from its row
  xch,   \* client chunks of the return definitions: "none" or "init"
  tval   \* the object of chunk U and of the terminal value; 0 before
qvars == <<vars, wch, wrefs, xch, tval>>
rcl == <<wch, wrefs, xch, tval>>

QInit == Init /\ wch = "none" /\ wrefs = {} /\ xch = [d \in RetIds |-> "none"] /\ tval = 0

\* The done reaction. outlineModel takes nextChunkId and a pending unit and
\* writes the dedupe entry of r. Its retry walks the fields, and each long
\* field takes the next ID and two units and pushes its pair. Then the retry
\* pushes the writer row at U and the reaction pushes C. One job.
RetPairs(base) == [j \in 1 .. RetP |-> Row(base + j, "T", {}, it, 2)]
QReturn ==
  /\ it = NItems + 1
  /\ q' = q \o RetPairs(nid)
            \o <<Row(nid, "W", {nid + j : j \in 1 .. RetP}, it, 1), Row(S, "C", {nid}, it, 1)>>
  /\ nid' = nid + 1 + RetP
  /\ debt' = debt + 1 + 2 * RetP
  /\ dd' = IF RetText THEN dd ELSE dd \cup {RObj}
  /\ it' = it + 1
  /\ UNCHANGED <<wire, closed, rd, chunk, cells, wi, ri, objs, bad, tc, rcl>>

\* A chunk that a reference reads is ready when it is an initialized text.
DefReady(d) ==
  IF d \in DOMAIN chunk THEN chunk[d] = "init"
  ELSE IF d \in RetIds THEN xch[d] = "init" ELSE FALSE

\* Initialize the terminal cell: parse "$U" and read chunk U. A resolved
\* chunk U parses its JSON, reads each definition it refers to and makes one
\* new object. With RetText its JSON is one reference, and its value is the
\* string of that text chunk: no object.
Settle ==
  IF wch = "resolved" /\ RetText
    THEN /\ wch' = "init" /\ UNCHANGED <<objs, tval>>
         /\ bad' = (bad \/ \E d \in wrefs : ~DefReady(d))
  ELSE IF wch = "resolved"
    THEN /\ wch' = "init" /\ objs' = objs + 1 /\ tval' = objs + 1
         /\ bad' = (bad \/ \E d \in wrefs : ~DefReady(d))
    ELSE IF wch = "init" THEN UNCHANGED <<wch, objs, tval, bad>>
    ELSE wch' = "missing" /\ UNCHANGED <<objs, tval, bad>>

\* A return definition pair makes its initialized text chunk.
ReadRT ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "T" /\ wire[rd + 1].job = RObj
  /\ LET d == wire[rd + 1].id IN
       /\ d \in RetIds
       /\ xch' = [xch EXCEPT ![d] = "init"]
       /\ bad' = (bad \/ xch[d] # "none")
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, objs, tc,
                 wch, wrefs, tval>>

\* The writer row makes a new resolved chunk U with no listener.
ReadW ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "W"
  /\ wch' = IF wch = "none" THEN "resolved" ELSE wch
  /\ wrefs' = wire[rd + 1].refs
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, objs, bad, tc,
                 xch, tval>>

\* close("$U"): the terminal cell at the write index, a new resolved cell, or
\* the reserved cell, which its waiting reader initializes at once.
ReadC ==
  /\ rd < Len(wire) /\ wire[rd + 1].k = "C"
  /\ IF tc.st = "pending"
       THEN /\ tc' = [st |-> "init", rec |-> wire[rd + 1].job, lis |-> TRUE]
            /\ Settle
       ELSE /\ tc' = [st |-> "resolved", rec |-> wire[rd + 1].job, lis |-> FALSE]
            /\ UNCHANGED <<wch, objs, tval, bad>>
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, chunk, cells, wi, ri, wrefs, xch>>

QRead ==
  \/ /\ rd < Len(wire) /\ wire[rd + 1].k \notin {"W", "C"} /\ wire[rd + 1].job # RObj
     /\ Read /\ UNCHANGED rcl
  \/ ReadRT
  \/ ReadW
  \/ ReadC

\* The terminal call: it reserves the terminal cell before C, or initializes
\* the resolved cell, reading chunk U.
QDemandDone ==
  /\ ri = NItems
  /\ IF tc.st = "resolved"
       THEN tc' = [tc EXCEPT !.st = "init"] /\ Settle
       ELSE tc' = [st |-> "pending", rec |-> 0, lis |-> TRUE] /\ UNCHANGED <<wch, objs, tval, bad>>
  /\ ri' = NItems + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, cells, wi, wrefs, xch>>

QYield == Yield /\ UNCHANGED rcl
QFlush == Flush /\ UNCHANGED rcl
QDemand == Demand /\ UNCHANGED rcl

QNext == QYield \/ QReturn \/ QFlush \/ QRead \/ QDemand \/ QDemandDone
QSpec == QInit /\ [][QNext]_qvars
\* Service of the producer, the transport and the client, without demand.
QProducerFair == QSpec /\ WF_qvars(QYield) /\ WF_qvars(QReturn) /\ WF_qvars(QFlush)
  /\ WF_qvars(QRead)
QFairSpec == QProducerFair /\ WF_qvars(QDemand)
QDoneFairSpec == QFairSpec /\ WF_qvars(QDemandDone)

ItemDefs == SelectSeq(Pushed, LAMBDA r : r.k = "T" /\ r.job # RObj)
RetDefs == SelectSeq(Pushed, LAMBDA r : r.k = "T" /\ r.job = RObj)
Writers == SelectSeq(Pushed, LAMBDA r : r.k = "W")
WRead == \E j \in 1 .. rd : wire[j].k = "W"

(* Before each item job nextChunkId is 2 plus the long fields of the earlier
   records. The done job writes the dedupe entry of r, takes U first and then
   U + 1 .. U + RetP for the long fields in field order, so nextChunkId ends
   at U + 1 + RetP. The item definitions have the IDs 2 .. 1 + PTotal in push
   order. The writer row is the only row at U. A text return writes no
   dedupe entry.
   @ref LLP 0153#b3
   @ref LLP 0154#b3 *)
QIdsMonotone ==
  /\ dd = IF it > NItems + 1 THEN RetDd ELSE {0}
  /\ nid = 2 + PBefore(it) + (IF it > NItems + 1 THEN 1 + RetP ELSE 0)
  /\ \A j \in 1 .. Len(ItemDefs) : ItemDefs[j].id = 1 + j
  /\ \A j \in 1 .. Len(RetDefs) : RetDefs[j].id = U + j
  /\ nid = 2 + Len(ItemDefs) + Len(Writers) + Len(RetDefs)
  /\ \A j \in 1 .. Len(Pushed) : (Pushed[j].id = U) = (Pushed[j].k = "W")
  /\ Len(Writers) <= 1

(* The return block is the RetP return definition pairs, then the writer row,
   which refers to exactly their IDs, then C, which refers to exactly U. No
   other row refers to U or to a return definition, and every return
   definition comes before the writer row.
   @ref LLP 0153#b3
   @ref LLP 0154#b3 *)
QReturnRefs ==
  \A j \in 1 .. Len(Pushed) :
    /\ Pushed[j].k = "W" =>
         /\ j > RetP
         /\ \A m \in j - RetP .. j - 1 : Pushed[m].k = "T" /\ Pushed[m].job = RObj
         /\ Pushed[j].refs = {Pushed[m].id : m \in j - RetP .. j - 1}
    /\ Pushed[j].k = "T" /\ Pushed[j].job = RObj =>
         \E m \in j + 1 .. Len(Pushed) : Pushed[m].k = "W"
    /\ Pushed[j].k = "C" => j > 1 /\ Pushed[j - 1].k = "W" /\ Pushed[j].refs = {U}
    /\ U \in Pushed[j].refs => Pushed[j].k = "C"
    /\ Pushed[j].refs \cap RetIds # {} => Pushed[j].k = "W"

(* The client reads every return definition before the writer row and the
   writer row before C. Chunk U is read only when the terminal cell
   initializes, and then it is there: the terminal cell is initialized
   exactly when chunk U is, and then chunk U has its object. A text return
   makes no object: its value is the string of chunk U + 1.
   @ref LLP 0153#b4
   @ref LLP 0154#b4 *)
QWriterReady ==
  /\ wch # "missing"
  /\ (tc.st = "init") = (wch = "init")
  /\ (wch # "none") = WRead
  /\ CRead => WRead
  /\ WRead => \A d \in RetIds : xch[d] = "init"
  /\ (wch = "init" /\ ~RetText) = (tval > 0)

(* Every definition, of an item or of the return, is initialized once, and
   every record cell and chunk U, whenever it initializes, finds each
   definition it reads initialized.
   @ref LLP 0153#b4
   @ref LLP 0154#b4 *)
QDefsReady == ~bad

(* Each cell holds the item of its ordinal and each initialized record cell
   its own object, and the object of the terminal value is new: no item cell
   holds it.
   @ref LLP 0153#b4
   @ref LLP 0154#b4 *)
QCellIdentity ==
  /\ CellIdentity
  /\ tval > 0 => \A c \in 1 .. Len(cells) : cells[c].val # tval
  /\ tval <= objs

(* The debt is the queued units plus the stop unit until C is pushed. Each
   return pair carries two units and the writer row the outline unit. The
   completion comes only after C, with nothing queued.
   @ref LLP 0153#b3
   @ref LLP 0154#b3 *)
QDebit == Debit

(* The terminal cell follows from the dispatch of C and the terminal call
   alone, as in LLP 0151 B13. The server completion is not a condition.
   @ref LLP 0153#b4
   @ref LLP 0154#b4 *)
QDoneCell == DoneCell

(* With service and demand through the terminal ordinal, every item cell,
   the terminal cell, chunk U and the return definitions initialize and the
   debt reaches zero.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QTerminates ==
  <>(closed /\ rd = Len(wire) /\ ri = NItems + 1 /\ tc.st = "init" /\ wch = "init"
     /\ (\A d \in RetIds : xch[d] = "init")
     /\ \A c \in 1 .. NItems : cells[c].st = "init")

(* Under service with no fairness of the terminal call: every row is read,
   the return definitions are initialized, and chunk U is resolved, or
   initialized when the terminal call has run.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QDrained ==
  <>(closed /\ rd = Len(wire) /\ wch \in {"resolved", "init"} /\ Len(cells) = NItems
     /\ (\A d \in RetIds : xch[d] = "init")
     /\ \A c \in 1 .. NItems : cells[c].st \in {"resolved", "init"})
=============================================================================
