-------------------------- MODULE FlightReturnDemand --------------------------
\* LLP 0152: the block runs of LLP 0151 with a return r of Rscalar. The entries
\* are derived from NItems and Recs as in FlightPublicationBlocks, then the
\* writer row and C, which one done job pushes. A client and a consumer that
\* calls next() Want times are those of FlightYieldDemand, with the chunk of
\* the writer ID. The loop model keeps the actual close of the writable apart
\* from the C submission: after a false sample on the last entry the flush
\* clears the destination, and the close waits for drain and a later flush.
\* RD maps this state to FlightReturnCertificate.
\* RetRefines is checked with two items, one record site and three calls.
\* LLP 0152 gives source guidance. R-109 records the checked bound.
EXTENDS FlightIteratorHintsFlush, FlightYieldJobs

CONSTANT Want \* next() calls of the consumer program, for ordinals 1 .. Want
ASSUME Want \in 0 .. NItems + 1

\* Entries 1 and 2 are the start row and the root model row. Item a has one
\* entry, a text pair, or the p pairs and the yield row of its record. Then
\* the writer row and C.
ASSUME NRoot = 2
Stream == 1
ItemWidth(a) == IF IsRec(a) THEN P(a) + 1 ELSE 1
\* R-109 records the configured RetRefines check. The general layout instance remains open.
Lay == INSTANCE FlightItemLayout WITH N <- NItems, Width <- ItemWidth
EStart(a) == Lay!EStart(a)
ELast(a) == Lay!ELast(a)
Writer == EStart(NItems + 1)
Done == Writer + 1
RetNReg == Done
ItemOf(k) == Lay!ItemOf(k)
IsOwner(k) == k \in 3 .. Writer - 1 /\ IsRec(ItemOf(k)) /\ k = ELast(ItemOf(k))
RetRPair == {k \in 3 .. Writer - 1 : ~IsOwner(k)}
Spans == {<<EStart(a), ELast(a)>> : a \in {a \in 1 .. NItems : IsRec(a)}}
ASSUME NReg = RetNReg /\ RPair = RetRPair
ASSUME \A b \in Spans : \A k \in b[1] .. b[2] - 1 : RB(k) > 0
\* Every job of several entries: the blocks, and the writer row with C.
Jobs == Spans \cup {<<Writer, Done>>}

InBlock == \E b \in Spans : b[1] <= reg /\ reg < b[2]
\* Some job has pushed a strict nonempty prefix of its entries.
InJob == InBlock \/ reg = Writer

Out == wire \o sub
In(b, c) == c[1] # "H" /\ c[2] \in b[1] .. b[2]
Submitted(b) == \E j \in 1 .. Len(Out) : In(b, Out[j])
CSubmitted == \E j \in 1 .. Len(wire) : wire[j] = <<"R", Done>>

\* The certificate row of entry k.
U == 2 + PTotal
DefId(k) == 1 + Cardinality({m \in 3 .. k : m \in RetRPair /\ IsRec(ItemOf(m))})
CRow(k) ==
  IF k = 1 THEN Row(Stream, "X", {}, 0, 1)
  ELSE IF k = 2 THEN Row(0, "M0", {}, 0, 1)
  ELSE IF k = Writer THEN Row(U, "W", {}, NItems + 1, 1)
  ELSE IF k = Done THEN Row(Stream, "C", {U}, NItems + 1, 1)
  ELSE IF k \notin 3 .. Writer - 1 THEN Row(0, "bad", {}, 0, 0)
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
  chk,   \* definition entries the client has initialized
  cbad,  \* a record cell initialized before one of its definitions, or a
         \* definition entry read twice
  wst    \* client chunk of the writer ID: "none", "resolved", "init", "missing"
cvars == <<cl, cw, cr, alloc, chk, cbad, wst>>
dvars == <<vars, cvars>>

DInit ==
  /\ Init
  /\ cl = <<>> /\ cw = 0 /\ cr = 0 /\ alloc = 0 /\ chk = {} /\ cbad = FALSE
  /\ wst = "none"

IsDef(k) == k \in RetRPair /\ IsRec(ItemOf(k))
IsText(k) == k \in RetRPair /\ ~IsRec(ItemOf(k))
OwnDefs(k) == EStart(ItemOf(k)) .. k - 1
ReadyC(k) == OwnDefs(k) \subseteq chk
Fresh == alloc + 1
\* The terminal cell initializes: it parses "$U" and reads chunk U.
Settle(w) == IF w \in {"resolved", "init"} THEN "init" ELSE "missing"

\* The client reads regular entry k.
Absorb(k) ==
  CASE IsDef(k) ->
         /\ chk' = chk \cup {k} /\ cbad' = (cbad \/ k \in chk)
         /\ UNCHANGED <<cl, cw, cr, alloc, wst>>
    [] IsText(k) ->
         /\ cl' = IF cw < Len(cl)
                    THEN [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                    ELSE Append(cl, [st |-> "init", row |-> k, val |-> 0, lis |-> FALSE])
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad, wst>>
    [] IsOwner(k) ->
         /\ IF cw < Len(cl)
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k,
                                       ![cw + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(k))
              ELSE /\ cl' = Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
                   /\ UNCHANGED <<alloc, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk, wst>>
    \* resolveModel: a new resolved chunk at U with no listener.
    [] k = Writer ->
         /\ wst' = IF wst = "none" THEN "resolved" ELSE wst
         /\ UNCHANGED <<cl, cw, cr, alloc, chk, cbad>>
    \* close("$U"): the terminal cell at the write index, resolved, or the
    \* reserved cell, which its waiting reader initializes at once.
    [] k = Done ->
         /\ IF cw < Len(cl)
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                   /\ wst' = Settle(wst)
              ELSE /\ cl' = Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
                   /\ UNCHANGED wst
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad>>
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
                   /\ wst' = Settle(wst)
                   /\ UNCHANGED <<alloc, cbad>>
            ELSE IF cl[cr + 1].st = "resolved"
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init", ![cr + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(cl[cr + 1].row))
                   /\ UNCHANGED wst
              ELSE UNCHANGED <<cl, alloc, cbad, wst>>
       ELSE /\ cl' = Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> TRUE])
            /\ UNCHANGED <<alloc, cbad, wst>>
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, chk>>

Lift(Act) == Act /\ ClientStep
JobNext == Next /\ (InJob => Push \/ Read)
DNext == Lift(JobNext) \/ (Consume /\ UNCHANGED vars)
DSpec == DInit /\ [][DNext]_dvars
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
        ELSE IF reg = Writer THEN Writer - 1
        ELSE IF reg < 2 THEN 2 ELSE reg
YIt == 1 + Cardinality({a \in 1 .. NItems : ELast(a) <= YReg}) + (IF YReg = Done THEN 1 ELSE 0)
YNid == 2 + Cardinality({m \in 3 .. YReg : m \in RetRPair /\ IsRec(ItemOf(m))})
          + (IF YReg = Done THEN 1 ELSE 0)
SubIds == RIds(Out)
Unsub == LET sids == SubIds IN
           SelectSeq([k \in 1 .. YReg |-> k], LAMBDA k : \A j \in 1 .. Len(sids) : sids[j] # k)
RECURSIVE ChunkCount(_)
ChunkCount(s) == IF s = <<>> THEN 0 ELSE Len(Chunks(Head(s))) + ChunkCount(Tail(s))
YDebt == ChunkCount(Unsub) + (IF YReg < Done THEN 1 ELSE 0)
YQ == CRows(Unsub)
YWire == CRows(SubIds)
YClosed == closed \/ \E j \in 1 .. Len(SubIds) : SubIds[j] = Done
DChunk == [d \in 2 .. MaxId |-> IF \E m \in chk : DefId(m) = d THEN "init" ELSE "none"]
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

RD == INSTANCE FlightReturnCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- {0}, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- Min(cw, NItems), ri <- cr, objs <- alloc, bad <- cbad,
        tc <- DDone, wch <- wst

(* No flush submits an entry of a job before the whole job is queued. For
   the done job: the writer row is submitted only with C queued, so a cut
   between them is a pressure cut.
   @ref LLP 0152#b5 *)
JobsWhole == \A b \in Jobs : Submitted(b) => reg >= b[2]

(* The writable closes only in a flush that kept the destination, after the
   C submission. A false sample on the last entry leaves it open until a
   drain and a later flush.
   @ref LLP 0152#b5 *)
CloseOrder == closed => dest /\ CSubmitted /\ reg = Done /\ rq = <<>>

(* Under the mapping RD, every behaviour is a behaviour of the safety spec
   of FlightReturnCertificate. The second push of the done job is RReturn,
   the client step of the writer row is ReadW, that of C is ReadC, and the
   terminal call is RDemandDone.
   @ref LLP 0152#b6 *)
RetRefines == RD!RSpec

(* The concrete terminal cell and writer chunk meet WriterReady under RD.
   @ref LLP 0152#b6 *)
RWriterReady == RD!WriterReady

(* The concrete terminal cell meets DoneCell under RD: it follows from the
   client dispatch of C and the terminal call, not from the server
   completion or the actual close.
   @ref LLP 0152#b6 *)
RDoneCell == RD!DoneCell
(* Under Service and Demand with Want = NItems + 1: every item cell, the
   terminal cell and the writer chunk initialize and the C submission comes.
   @ref LLP 0152#b7 *)
RTerminates == RD!RTerminates

(* Under Service, for every Want: the C submission comes, every row is read
   and every item cell and the writer chunk exist.
   @ref LLP 0152#b7 *)
RDrained == RD!RDrained

(* Under Service, the mapped behaviour meets weak fairness of the producer,
   transport and client steps of the certificate. ENABLED is that of the
   certificate.
   @ref LLP 0152#b7 *)
RProducerFair == RD!RProducerFair

(* Under Service and Demand with Want = NItems + 1, it also meets weak
   fairness of the certificate item calls and terminal call.
   @ref LLP 0152#b7 *)
RDoneFair == RD!RDoneFairSpec
=============================================================================
