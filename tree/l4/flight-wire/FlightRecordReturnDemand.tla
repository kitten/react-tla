----------------------- MODULE FlightRecordReturnDemand -----------------------
\* LLP 0153: the block runs of LLP 0151 with a distinct fresh flat record
\* return r with RetP long text fields. The entries are derived from NItems,
\* Recs and RetP: the item entries as in FlightReturnDemand, then the RetP
\* return definition pairs, the writer row and C, which one done job pushes.
\* The client and the consumer are those of FlightReturnDemand, with the
\* return definition entries and the object of chunk U. The loop model keeps
\* the actual close of the writable apart from the C submission. QD maps this
\* state to FlightRecordReturnCertificate. A pass covers only the finite
\* profiles. The proof is LLP 0153. With RetText, r is the long text string
\* of LLP 0154: one text pair, the writer row and C, no dedupe entry and no
\* object. SplitSpec separates each call from its then (LLP 0153 B4, B11).
EXTENDS FlightIteratorHintsFlush, FlightYieldJobs

CONSTANTS
  Want,   \* next() calls of the consumer program, for ordinals 1 .. Want
  RetP,   \* long text fields of r
  RetText \* r is a long text string (LLP 0154), not a record
ASSUME Want \in 0 .. NItems + 1 /\ RetP \in Nat /\ RetText \in BOOLEAN
ASSUME RetText => RetP = 1

\* Entries 1 and 2 are the start row and the root model row. Item a has one
\* entry, a text pair, or the p pairs and the yield row of its record. Then
\* the return pairs, the writer row and C.
ASSUME NRoot = 2
Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* The layout facts of the blocks are proved in FlightItemLayoutProof.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == Lay!ELast(a)
RetStart == EStart(NItems + 1)
Writer == RetStart + RetP
Done == Writer + 1
QNReg == Done
IsItemEntry(k) == k \in 3 .. RetStart - 1
ItemOf(k) == Lay!ItemOf(k)
IsOwner(k) == IsItemEntry(k) /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
IsRetDef(k) == k \in RetStart .. Writer - 1
QRPair == {k \in 3 .. RetStart - 1 : ~IsOwner(k)} \cup (RetStart .. Writer - 1)
Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}
ASSUME NReg = QNReg /\ RPair = QRPair
ASSUME \A b \in Spans : \A k \in b[1] .. b[2] - 1 : RB(k) > 0
ASSUME \A k \in RetStart .. Writer - 1 : RB(k) > 0
\* Every job of several entries: the blocks, and the done job.
RetJob == <<RetStart, Done>>
Jobs == Spans \cup {RetJob}

InBlock == \E b \in Spans : b[1] <= reg /\ reg < b[2]
InRet == RetStart <= reg /\ reg < Done
\* Some job has pushed a strict nonempty prefix of its entries.
InJob == InBlock \/ InRet

Out == wire \o sub
In(b, c) == c[1] # "H" /\ c[2] \in b[1] .. b[2]
Submitted(b) == \E j \in 1 .. Len(Out) : In(b, Out[j])
CSubmitted == \E j \in 1 .. Len(wire) : wire[j] = <<"R", Done>>

\* The certificate row of entry k.
U == 2 + PTotal
RObj == NItems + 1
IsItemDef(k) == IsItemEntry(k) /\ k \in QRPair /\ IsRec(ItemOf(k))
IsText(k) == IsItemEntry(k) /\ k \in QRPair /\ ~IsRec(ItemOf(k))
DefId(k) == 1 + Cardinality({m \in 3 .. k : IsItemDef(m)})
RetId(k) == U + k - RetStart + 1
RetIdSet == {U + j : j \in 1 .. RetP}
CRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF IsRetDef(k) THEN Row(RetId(k), "T", {}, RObj, 2)
  ELSE IF k = Writer THEN Row(U, "W", RetIdSet, RObj, 1)
  ELSE IF k = Done THEN Row(Stream, "C", {U}, RObj, 1)
  ELSE IF ~IsItemEntry(k) THEN Row(0, "bad", {}, 0, 0)
  ELSE IF ~IsRec(ItemOf(k)) THEN Row(Stream, "V", {}, ItemOf(k), Len(Chunks(k)))
  ELSE IF IsOwner(k)
    THEN Row(Stream, "Y", {DefId(m) : m \in EStart(ItemOf(k)) .. k - 1}, ItemOf(k),
               Len(Chunks(k)))
    ELSE Row(DefId(k), "T", {}, ItemOf(k), Len(Chunks(k)))
CRows(s) == [j \in 1 .. Len(s) |-> CRow(s[j])]

VARIABLES
  cl,    \* client cells: [st, row (the entry read into it, or 0), val, lis]
  cw,    \* write index of the controller
  cr,    \* read index of the consumer
  alloc, \* objects the client has made
  chk,   \* definition entries the client has initialized, items and return
  cbad,  \* a record cell or chunk U initialized before one of its
         \* definitions, or a definition entry read twice
  wst,   \* client chunk of the writer ID: "none", "resolved", "init", "missing"
  tobj   \* the object of chunk U and of the terminal value; 0 before
cvars == <<cl, cw, cr, alloc, chk, cbad, wst, tobj>>
dvars == <<vars, cvars>>

DInit ==
  /\ Init
  /\ cl = <<>> /\ cw = 0 /\ cr = 0 /\ alloc = 0 /\ chk = {} /\ cbad = FALSE
  /\ wst = "none" /\ tobj = 0

IsDef(k) == IsItemDef(k) \/ IsRetDef(k)
OwnDefs(k) == EStart(ItemOf(k)) .. k - 1
ReadyC(k) == OwnDefs(k) \subseteq chk
RetDefs == RetStart .. Writer - 1
Fresh == alloc + 1
\* The terminal cell initializes: it parses "$U" and reads chunk U. A
\* resolved chunk U reads the return definitions and makes one new object,
\* or, with RetText, gives the string of its one text chunk.
Settle ==
  IF wst = "resolved" /\ RetText
    THEN /\ wst' = "init" /\ UNCHANGED <<alloc, tobj>>
         /\ cbad' = (cbad \/ ~(RetDefs \subseteq chk))
  ELSE IF wst = "resolved"
    THEN /\ wst' = "init" /\ alloc' = Fresh /\ tobj' = Fresh
         /\ cbad' = (cbad \/ ~(RetDefs \subseteq chk))
    ELSE IF wst = "init" THEN UNCHANGED <<wst, alloc, tobj, cbad>>
    ELSE wst' = "missing" /\ UNCHANGED <<alloc, tobj, cbad>>

\* Write a resolved cell at the write index: into a reserved cell with no
\* listener, or as a new cell.
Resolve(k) ==
  IF cw < Len(cl) THEN [cl EXCEPT ![cw + 1].st = "resolved", ![cw + 1].row = k]
  ELSE Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
\* A reserved cell with a listener at the write index.
Waiting == cw < Len(cl) /\ cl[cw + 1].lis

\* The client reads regular entry k.
Absorb(k) ==
  CASE IsDef(k) ->
         /\ chk' = chk \cup {k} /\ cbad' = (cbad \/ k \in chk)
         /\ UNCHANGED <<cl, cw, cr, alloc, wst, tobj>>
    [] IsText(k) ->
         /\ cl' = IF cw < Len(cl)
                    THEN [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                    ELSE Append(cl, [st |-> "init", row |-> k, val |-> 0, lis |-> FALSE])
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad, wst, tobj>>
    [] IsOwner(k) ->
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k,
                                       ![cw + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(k))
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED <<alloc, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk, wst, tobj>>
    \* resolveModel: a new resolved chunk at U with no listener.
    [] k = Writer ->
         /\ wst' = IF wst = "none" THEN "resolved" ELSE wst
         /\ UNCHANGED <<cl, cw, cr, alloc, chk, cbad, tobj>>
    \* close("$U"): the terminal cell at the write index, resolved, or the
    \* reserved cell, which its waiting reader initializes at once.
    [] k = Done ->
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                   /\ Settle
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED <<wst, alloc, tobj, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk>>
    [] OTHER -> UNCHANGED cvars

\* Only Read appends to dec. Every other step leaves the client unchanged.
ClientStep ==
  IF Len(dec') = Len(dec) + 1 THEN Absorb(dec'[Len(dec')]) ELSE UNCHANGED cvars

\* The consumer calls next(): it reserves a cell with a listener past the
\* write index, or reads the written cell, initializing a resolved record to
\* a new object and the resolved terminal cell to the done result.
Consume ==
  /\ cr < Want
  /\ IF cr < Len(cl)
       THEN IF cl[cr + 1].st = "resolved" /\ cl[cr + 1].row = Done
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init"]
                   /\ Settle
            ELSE IF cl[cr + 1].st = "resolved"
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init", ![cr + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(cl[cr + 1].row))
                   /\ UNCHANGED <<wst, tobj>>
              ELSE UNCHANGED <<cl, alloc, cbad, wst, tobj>>
       ELSE /\ cl' = Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> TRUE])
            /\ UNCHANGED <<alloc, cbad, wst, tobj>>
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, chk>>

Lift(Act) == Act /\ ClientStep
JobNext == Next /\ (InJob => Push \/ Read)
DNext == Lift(JobNext) \/ (Consume /\ UNCHANGED vars)
DSpec == DInit /\ [][DNext]_dvars

\* A split consumer (LLP 0153 B4). SCall is next() alone: it reserves a cell
\* with no listener past the write index, or returns the written cell as it
\* is. SThen(c) is a then on the cell of ordinal c, at any later time: with a
\* resolve handler it adds the listener of a reserved cell, and any first
\* then initializes a resolved cell. Then attachments run in any order.
\* FlightRecordReturnSplitDemand maps it to a split certificate (LLP 0153
\* B11).
SCall ==
  /\ cr < Want
  /\ cl' = IF cr < Len(cl) THEN cl
           ELSE Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> FALSE])
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, alloc, chk, cbad, wst, tobj>>
SThen(c) ==
  /\ c <= cr
  /\ CASE cl[c].st = "pending" /\ ~cl[c].lis ->
            /\ cl' = [cl EXCEPT ![c].lis = TRUE]
            /\ UNCHANGED <<alloc, cbad, wst, tobj>>
       [] cl[c].st = "resolved" /\ cl[c].row = Done ->
            /\ cl' = [cl EXCEPT ![c].st = "init"]
            /\ Settle
       [] cl[c].st = "resolved" ->
            /\ cl' = [cl EXCEPT ![c].st = "init", ![c].val = Fresh]
            /\ alloc' = Fresh
            /\ cbad' = (cbad \/ ~ReadyC(cl[c].row))
            /\ UNCHANGED <<wst, tobj>>
       [] OTHER -> FALSE
  /\ UNCHANGED <<cw, cr, chk>>
SplitNext == Lift(JobNext) \/ ((SCall \/ \E c \in 1 .. Want : SThen(c)) /\ UNCHANGED vars)
SplitSpec == DInit /\ [][SplitNext]_dvars
\* Service: weak fairness of the producer, transport and client steps, with
\* no flush, pipe or drain inside a job.
Service ==
  /\ WF_dvars(Lift(StartRender)) /\ WF_dvars(Lift(Call)) /\ WF_dvars(Lift(RootRow))
  /\ WF_dvars(Lift(Push)) /\ WF_dvars(Lift(Pipe /\ ~InJob)) /\ WF_dvars(Lift(Begin /\ ~InJob))
  /\ WF_dvars(Lift(HintEntry)) /\ WF_dvars(Lift(HintDone)) /\ WF_dvars(Lift(RegEntry))
  /\ WF_dvars(Lift(RegDone)) /\ WF_dvars(Lift(End)) /\ WF_dvars(Lift(Drain /\ ~InJob))
  /\ WF_dvars(Lift(Read))
\* Demand: the consumer program makes each of its Want calls.
Demand == WF_dvars(Consume /\ UNCHANGED vars)
ServiceSpec == DSpec /\ Service
DemandSpec == DSpec /\ Demand
DFairSpec == DSpec /\ Service /\ Demand

\* The mapping. Inside a job the certificate has not run the job yet. Hint
\* rows are erased. The certificate wire is every regular entry a flush has
\* submitted. The certificate completion is the C submission: the actual
\* close is later or at the same flush, never earlier (CloseOrder).
JobStart == CHOOSE b \in Spans : b[1] <= reg /\ reg < b[2]
YReg == IF InBlock THEN JobStart[1] - 1
        ELSE IF InRet THEN RetStart - 1
        ELSE IF reg < 2 THEN 2 ELSE reg
YIt == 1 + Cardinality({a \in 1 .. NItems : ELast(a) <= YReg}) + (IF YReg = Done THEN 1 ELSE 0)
YNid == 2 + Cardinality({m \in 3 .. YReg : IsItemDef(m)})
          + (IF YReg = Done THEN 1 + RetP ELSE 0)
SubIds == RIds(Out)
Unsub == LET sids == SubIds IN
           SelectSeq([k \in 1 .. YReg |-> k], LAMBDA k : \A j \in 1 .. Len(sids) : sids[j] # k)
RECURSIVE ChunkCount(_)
ChunkCount(s) == IF s = <<>> THEN 0 ELSE Len(Chunks(Head(s))) + ChunkCount(Tail(s))
YDebt == ChunkCount(Unsub) + (IF YReg < Done THEN 1 ELSE 0)
YQ == CRows(Unsub)
YWire == CRows(SubIds)
YClosed == closed \/ \E j \in 1 .. Len(SubIds) : SubIds[j] = Done
YDd == IF YReg = Done /\ ~RetText THEN {0, RObj} ELSE {0}
DChunk == [d \in 2 .. MaxId |-> IF \E m \in chk : IsItemDef(m) /\ DefId(m) = d
                                  THEN "init" ELSE "none"]
DXch == [d \in RetIdSet |-> IF \E m \in chk : IsRetDef(m) /\ RetId(m) = d
                              THEN "init" ELSE "none"]
WriterRead == \E j \in 1 .. Len(dec) : dec[j] = Writer
DWrefs == IF WriterRead THEN CRow(Writer).refs ELSE {}
Min(a, b) == IF a < b THEN a ELSE b
DCells == [c \in 1 .. Min(Len(cl), NItems) |->
             [st |-> cl[c].st,
              refs |-> IF cl[c].row = 0 THEN {} ELSE CRow(cl[c].row).refs,
              rec |-> IF cl[c].row = 0 THEN 0 ELSE CRow(cl[c].row).job,
              val |-> cl[c].val, lis |-> cl[c].lis]]
DDone == IF Len(cl) > NItems
           THEN [st |-> cl[NItems + 1].st,
                 rec |-> IF cl[NItems + 1].row = 0 THEN 0 ELSE CRow(cl[NItems + 1].row).job,
                 lis |-> cl[NItems + 1].lis]
           ELSE [st |-> "none", rec |-> 0, lis |-> FALSE]

QD == INSTANCE FlightRecordReturnCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- YDd, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- Min(cw, NItems), ri <- cr, objs <- alloc, bad <- cbad,
        tc <- DDone, wch <- wst, wrefs <- DWrefs, xch <- DXch, tval <- tobj

(* No flush submits an entry of a job before the whole job is queued. For
   the done job: no return pair, and not the writer row, is submitted
   before C is queued, so a cut inside the done job is a pressure cut.
   @ref LLP 0153#b5
   @ref LLP 0154#b5 *)
QJobsWhole == \A b \in Jobs : Submitted(b) => reg >= b[2]

(* The writable closes only in a flush that kept the destination, after the
   C submission. A false sample on the last entry leaves it open until a
   drain and a later flush.
   @ref LLP 0153#b5
   @ref LLP 0154#b5 *)
QCloseOrder == closed => dest /\ CSubmitted /\ reg = Done /\ rq = <<>>

(* Under the mapping QD, every behaviour is a behaviour of the safety spec
   of FlightRecordReturnCertificate. The last push of the done job is
   QReturn, the client steps of the return pairs, the writer row and C are
   ReadRT, ReadW and ReadC, and the terminal call is QDemandDone.
   @ref LLP 0153#b6
   @ref LLP 0154#b6 *)
QRefines == QD!QSpec

(* The concrete writer chunk, return definitions and terminal object meet
   QWriterReady under QD.
   @ref LLP 0153#b6
   @ref LLP 0154#b6 *)
QMWriterReady == QD!QWriterReady

(* The concrete client meets QDefsReady under QD: chunk U initializes only
   with every return definition initialized.
   @ref LLP 0153#b6
   @ref LLP 0154#b6 *)
QMDefsReady == QD!QDefsReady

(* The concrete objects meet QCellIdentity under QD: the terminal object is
   new and no item cell holds it.
   @ref LLP 0153#b6
   @ref LLP 0154#b6 *)
QMCellIdentity == QD!QCellIdentity

(* The concrete terminal cell meets DoneCell under QD.
   @ref LLP 0153#b6
   @ref LLP 0154#b6 *)
QMDoneCell == QD!QDoneCell

(* Under Service and Demand with Want = NItems + 1: every item cell, the
   terminal cell, chunk U and the return definitions initialize and the C
   submission comes.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QMTerminates == QD!QTerminates

(* Under Service, for every Want: the C submission comes, every row is read,
   and every item cell, the return definitions and chunk U exist.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QMDrained == QD!QDrained

(* Under Service, the mapped behaviour meets weak fairness of the producer,
   transport and client steps of the certificate. ENABLED is that of the
   certificate.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QMProducerFair == QD!QProducerFair

(* Under Service and Demand with Want = NItems + 1, it also meets weak
   fairness of the certificate item calls and terminal call.
   @ref LLP 0153#b7
   @ref LLP 0154#b7 *)
QMDoneFair == QD!QDoneFairSpec
=============================================================================
