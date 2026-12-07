------------------------- MODULE FlightYieldCertificate -------------------------
\* LLP 0151 B3-B4: the inductive producer/decoder certificate of a generator
\* that yields text items and fresh flat records with long text fields, then
\* returns undefined. One step is one job. The server state is the next ID,
\* the pending debt, the dedupe entries and the regular queue; the client
\* state is the chunks, the iterator cells and the write and read indexes.
\* The start row and the root model row are queued, as after the root task.
\* A flush moves a nonempty prefix of whole rows to the wire, so a block can be
\* cut and resumed after a drain. Byte sizes, hints and the staged view are in
\* FlightPublicationBlocks. A pass covers only the finite profiles; it is not
\* the proof for every number of items. The proof is LLP 0151.
EXTENDS Naturals, Sequences, FiniteSets, FlightYieldJobs

NRec == Cardinality(Recs)

S == 1 \* the stream ID; the root model is at ID 0

VARIABLES
  it,     \* next item to yield; NItems + 1 is the return
  nid,    \* nextChunkId
  debt,   \* pendingChunks
  dd,     \* objects with a dedupe entry: 0 is the root record, i is record i
  q,      \* regular queue
  wire,   \* rows accepted by the writable, in order
  closed,
  rd,     \* rows the client has processed
  chunk,  \* client chunk status by ID: "none" or "init"
  cells,  \* iterator cells: [st, json refs, rec, val, lis]
  wi,     \* write index of the controller
  ri,     \* read index of the consumer
  objs,   \* client objects made so far
  bad     \* some read found a definition not initialized, or a row reused an ID
vars == <<it, nid, debt, dd, q, wire, closed, rd, chunk, cells, wi, ri, objs, bad>>

Init ==
  /\ it = 1 /\ nid = 2 /\ dd = {0}
  /\ q = <<Row(S, "X", {}, 0, 1), Row(0, "M0", {}, 0, 1)>>
  /\ debt = 3 \* start row, root task, stop unit
  /\ wire = <<>> /\ closed = FALSE /\ rd = 0
  /\ chunk = [d \in 2 .. MaxId |-> "none"]
  /\ cells = <<>> /\ wi = 0 /\ ri = 0 /\ objs = 0 /\ bad = FALSE

\* The text definition pairs of record i, at the next p IDs in field order.
Pairs(i, base) == [j \in 1 .. P(i) |-> Row(base + j - 1, "T", {}, i, 2)]
Ids(i, base) == {base + j - 1 : j \in 1 .. P(i)}

\* One progress reaction: a text item is one direct pair at the stream ID; a
\* record item is p pairs and then the yield row, with no dedupe read hit and
\* no entry written; the return is C. Each is one synchronous job.
Yield ==
  /\ it <= NItems
  /\ IF IsRec(it)
       THEN /\ it \notin dd
            /\ q' = q \o Pairs(it, nid) \o <<Row(S, "Y", Ids(it, nid), it, 1)>>
            /\ nid' = nid + P(it)
            /\ debt' = debt + 1 + 2 * P(it)
            /\ UNCHANGED dd
       ELSE /\ q' = Append(q, Row(S, "V", {}, it, 2))
            /\ debt' = debt + 2
            /\ UNCHANGED <<nid, dd>>
  /\ it' = it + 1
  /\ UNCHANGED <<wire, closed, rd, chunk, cells, wi, ri, objs, bad>>

Return ==
  /\ it = NItems + 1
  /\ q' = Append(q, Row(S, "C", {}, it, 1))
  /\ it' = it + 1
  /\ UNCHANGED <<nid, debt, dd, wire, closed, rd, chunk, cells, wi, ri, objs, bad>>

RECURSIVE Units(_)
Units(s) == IF s = <<>> THEN 0 ELSE Head(s).u + Units(Tail(s))

\* A flush, or the resumption after drain, accepts a nonempty prefix of whole
\* rows and debits their units. It closes when no debt remains.
Flush ==
  /\ ~closed /\ q # <<>>
  /\ \E n \in 1 .. Len(q) :
       /\ wire' = wire \o SubSeq(q, 1, n)
       /\ q' = SubSeq(q, n + 1, Len(q))
       /\ debt' = debt - Units(SubSeq(q, 1, n))
       /\ closed' = (debt' = 0)
  /\ UNCHANGED <<it, nid, dd, rd, chunk, cells, wi, ri, objs, bad>>

\* Initialize a record cell: read each referenced definition, then make one
\* new object.
Ready(refs) == \A d \in refs : chunk[d] = "init"
InitCell(c) ==
  [c EXCEPT !.st = "init", !.val = objs + 1]

\* The client processes the next accepted row.
Read ==
  /\ rd < Len(wire)
  /\ LET r == wire[rd + 1] IN
     CASE r.k = "T" ->
            /\ chunk' = [chunk EXCEPT ![r.id] = "init"]
            /\ bad' = (bad \/ chunk[r.id] # "none")
            /\ UNCHANGED <<cells, wi, objs>>
       [] r.k = "V" ->
            /\ cells' = IF wi < Len(cells)
                          THEN [cells EXCEPT ![wi + 1].st = "init", ![wi + 1].rec = r.job]
                          ELSE Append(cells, [st |-> "init", refs |-> {},
                                 rec |-> r.job, val |-> 0, lis |-> FALSE])
            /\ wi' = wi + 1
            /\ UNCHANGED <<chunk, objs, bad>>
       [] r.k = "Y" ->
            \* enqueueModel: a new resolved cell, or a reserved cell that a
            \* waiting reader initializes at once.
            /\ IF wi < Len(cells)
                 THEN /\ cells' = [cells EXCEPT ![wi + 1] =
                           InitCell([@ EXCEPT !.refs = r.refs, !.rec = r.job])]
                      /\ objs' = objs + 1
                      /\ bad' = (bad \/ ~Ready(r.refs))
                 ELSE /\ cells' = Append(cells, [st |-> "resolved", refs |-> r.refs,
                                    rec |-> r.job, val |-> 0, lis |-> FALSE])
                      /\ UNCHANGED <<objs, bad>>
            /\ wi' = wi + 1
            /\ UNCHANGED chunk
       [] OTHER -> UNCHANGED <<chunk, cells, wi, objs, bad>>
  /\ rd' = rd + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, ri>>

\* The consumer calls next(): it reserves a pending cell with a listener, or
\* reads a cell that the controller wrote, initializing a resolved one.
Demand ==
  /\ ri < NItems
  /\ IF ri < Len(cells)
       THEN IF cells[ri + 1].st = "resolved"
              THEN /\ cells' = [cells EXCEPT ![ri + 1] = InitCell(@)]
                   /\ objs' = objs + 1
                   /\ bad' = (bad \/ ~Ready(cells[ri + 1].refs))
              ELSE UNCHANGED <<cells, objs, bad>>
       ELSE /\ cells' = Append(cells, [st |-> "pending", refs |-> {}, rec |-> 0,
                             val |-> 0, lis |-> TRUE])
            /\ UNCHANGED <<objs, bad>>
  /\ ri' = ri + 1
  /\ UNCHANGED <<it, nid, debt, dd, q, wire, closed, rd, chunk, wi>>

Next == Yield \/ Return \/ Flush \/ Read \/ Demand
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Yield) /\ WF_vars(Return) /\ WF_vars(Flush)
  /\ WF_vars(Read) /\ WF_vars(Demand)
\* FairSpec without demand: the target of YieldFair in FlightPublicationBlocks.
ProducerFair == Spec /\ WF_vars(Yield) /\ WF_vars(Return) /\ WF_vars(Flush)
  /\ WF_vars(Read)

Pushed == wire \o q
Defs == SelectSeq(Pushed, LAMBDA r : r.k = "T")

(* Before the job of item i, nextChunkId is 2 plus the long fields of the
   earlier records, and no record has a dedupe entry. Each record's pairs
   have the next IDs in order, so the IDs are allocated monotonically, each
   once, and never at the stream ID or the root.
   @ref LLP 0151#b3 *)
IdsMonotone ==
  /\ nid = 2 + PBefore(it) /\ dd = {0}
  /\ \A j \in 1 .. Len(Defs) : Defs[j].id = 1 + j
  /\ nid = 2 + Len(Defs)

(* The yield row of each record refers to exactly the pairs of its own job,
   which come before it, and to no definition of another job; a pair is
   never an owner and an owner is always at the stream ID.
   @ref LLP 0151#b3 *)
OwnRefs ==
  \A j \in 1 .. Len(Pushed) : Pushed[j].k = "Y" =>
    /\ Pushed[j].id = S
    /\ Pushed[j].refs =
         {Pushed[m].id : m \in {m \in 1 .. j - 1 : Pushed[m].k = "T"
                                  /\ Pushed[m].job = Pushed[j].job}}
    /\ Cardinality(Pushed[j].refs) = P(Pushed[j].job)

(* The debt is the units of the queued rows plus the stop unit until C is
   accepted, so the request closes only after C, with nothing queued.
   @ref LLP 0151#b3 *)
Debit ==
  /\ debt = Units(q) + (IF \E j \in 1 .. Len(Pushed) : Pushed[j].k = "C" THEN 0 ELSE 1)
  /\ closed => q = <<>> /\ it = NItems + 2 /\ wire[Len(wire)].k = "C"

(* Every definition is initialized once, and every record cell, whenever
   it initializes, finds each definition it reads initialized.
   @ref LLP 0151#b4 *)
DefsReady == ~bad

(* Each cell holds the item of its ordinal, and each initialized record cell
   holds its own new object: no two cells share an object.
   @ref LLP 0151#b4 *)
CellIdentity ==
  /\ \A c \in 1 .. Len(cells) : cells[c].st # "pending" =>
       cells[c].rec = c /\ (cells[c].st = "init" /\ IsRec(c) => cells[c].val > 0)
  /\ \A c, d \in 1 .. Len(cells) :
       c # d /\ cells[c].val > 0 => cells[c].val # cells[d].val

(* The cells run to the larger of the write and read indexes. A cell past
   the write index was reserved: it is pending with a listener. A written
   cell past the read index is a resolved record or an initialized text with
   no listener. A written cell that was read is initialized.
   @ref LLP 0151#b8 *)
Reservation ==
  /\ Len(cells) = (IF wi > ri THEN wi ELSE ri)
  /\ \A c \in 1 .. Len(cells) :
       /\ c > wi => cells[c].st = "pending" /\ cells[c].lis /\ c <= ri
       /\ c <= wi /\ c > ri =>
            cells[c].st = (IF IsRec(c) THEN "resolved" ELSE "init") /\ ~cells[c].lis
       /\ c <= wi /\ c <= ri => cells[c].st = "init"

(* Without demand: the request closes, the client has read every accepted
   row and each authored item has its cell, resolved or initialized. It
   asserts no demand and no observer service.
   @ref LLP 0151#b11 *)
Drained ==
  <>(closed /\ rd = Len(wire) /\ Len(cells) = NItems
     /\ \A c \in 1 .. NItems : cells[c].st \in {"resolved", "init"})

(* With service and full demand, every item cell initializes and the
   request closes.
   @ref LLP 0151#b8 *)
Completes ==
  <>(closed /\ rd = Len(wire) /\ ri = NItems
     /\ \A c \in 1 .. NItems : cells[c].st = "init")
=============================================================================
