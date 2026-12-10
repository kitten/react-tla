-------------------------- MODULE FlightYieldDemand --------------------------
\* LLP 0151 B12-B13: the blocks of FlightPublicationBlocks with a client
\* iterator and a consumer that calls next() Want times, for the ordinals
\* 1 .. Want, up to the terminal ordinal NItems + 1. Each call is one atomic
\* step and does not wait for earlier calls to settle. The client keeps its
\* own cell array (with the terminal cell that close writes at the write
\* index), write and read indexes, object counter and set of initialized
\* definitions, updated from the entries it reads; none of it is derived
\* from dec. YD maps this state to FlightYieldCertificate with demand. The
\* producer, transport and decoder steps are those of FlightPublicationBlocks.
\* A pass covers only the finite profiles.
EXTENDS FlightPublicationBlocks

CONSTANT Want \* next() calls of the consumer program, for ordinals 1 .. Want
ASSUME Want \in 0 .. NItems + 1

VARIABLES
  cl,    \* client cells: [st, row (the entry read into it, or 0), val, lis]
  cw,    \* write index of the controller
  cr,    \* read index of the consumer
  alloc, \* objects the client has made
  chk,   \* definition entries the client has initialized
  cbad   \* a record cell initialized before one of its definitions, or a
         \* definition entry read twice
cvars == <<cl, cw, cr, alloc, chk, cbad>>
dvars == <<vars, cvars>>

DInit ==
  /\ Init
  /\ cl = <<>> /\ cw = 0 /\ cr = 0 /\ alloc = 0 /\ chk = {} /\ cbad = FALSE

IsDef(k) == k \in JobRPair /\ IsRec(ItemOf(k))
IsText(k) == k \in JobRPair /\ ~IsRec(ItemOf(k))
\* The definitions an owner entry refers to: the other entries of its block.
OwnDefs(k) == EStart(ItemOf(k)) .. k - 1
ReadyC(k) == OwnDefs(k) \subseteq chk
IsDone(k) == k = JobNReg
Fresh == alloc + 1

\* The client reads regular entry k: a definition initializes its chunk; a
\* text pair or an owner is written into the cell at the write index, which
\* a waiting reader may have reserved. A reserved record cell initializes at
\* once to a new object; otherwise the record cell is resolved.
Absorb(k) ==
  CASE IsDef(k) ->
         /\ chk' = chk \cup {k} /\ cbad' = (cbad \/ k \in chk)
         /\ UNCHANGED <<cl, cw, cr, alloc>>
    [] IsText(k) ->
         /\ cl' = IF cw < Len(cl)
                    THEN [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                    ELSE Append(cl, [st |-> "init", row |-> k, val |-> 0, lis |-> FALSE])
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad>>
    [] IsOwner(k) ->
         /\ IF cw < Len(cl)
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k,
                                       ![cw + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(k))
              ELSE /\ cl' = Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
                   /\ UNCHANGED <<alloc, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk>>
    \* close: the terminal cell at the write index, resolved, or the reserved
    \* cell, which its waiting reader initializes at once. No object is
    \* counted and no definition is read.
    [] IsDone(k) ->
         /\ cl' = IF cw < Len(cl)
                    THEN [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                    ELSE Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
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
       THEN IF cl[cr + 1].st = "resolved" /\ IsDone(cl[cr + 1].row)
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init"]
                   /\ UNCHANGED <<alloc, cbad>>
            ELSE IF cl[cr + 1].st = "resolved"
              THEN /\ cl' = [cl EXCEPT ![cr + 1].st = "init", ![cr + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(cl[cr + 1].row))
              ELSE UNCHANGED <<cl, alloc, cbad>>
       ELSE /\ cl' = Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> TRUE])
            /\ UNCHANGED <<alloc, cbad>>
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, chk>>

Lift(Act) == Act /\ ClientStep
DNext == Lift(BlocksNext) \/ (Consume /\ UNCHANGED vars)
DSpec == DInit /\ [][DNext]_dvars
\* Service: the weak fairness of BlocksFairSpec, for the same actions.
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

\* The certificate client state from the concrete one. A cell keeps the
\* entry it was written from; its record ordinal and references are those of
\* that entry's certificate row.
DChunk == [d \in 2 .. MaxId |-> IF \E m \in chk : DefId(m) = d THEN "init" ELSE "none"]
Min(a, b) == IF a < b THEN a ELSE b
DCells == [c \in 1 .. Min(Len(cl), NItems) |->
             [st |-> cl[c].st,
              refs |-> IF cl[c].row = 0 THEN {} ELSE CRow(cl[c].row).refs,
              rec |-> IF cl[c].row = 0 THEN 0 ELSE CRow(cl[c].row).job,
              val |-> cl[c].val, lis |-> cl[c].lis]]
\* The concrete terminal cell, the client cell at ordinal NItems + 1.
DDone == IF Len(cl) > NItems
           THEN [st |-> cl[NItems + 1].st,
                 rec |-> IF cl[NItems + 1].row = 0 THEN 0 ELSE CRow(cl[NItems + 1].row).job,
                 lis |-> cl[NItems + 1].lis]
           ELSE [st |-> "none", rec |-> 0, lis |-> FALSE]

YD == INSTANCE FlightYieldCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- {0}, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- Min(cw, NItems), ri <- cr, objs <- alloc, bad <- cbad,
        tc <- DDone

(* Under the mapping YD, every behaviour of DSpec is a behaviour of the
   safety spec of FlightYieldCertificate with demand. A consumer call is a
   certificate Demand step, or DemandDone for the terminal ordinal; the
   client step of C is the certificate Read of C; the other steps map as in
   YieldRefines.
   @ref LLP 0151#b12 *)
DemandRefines == YD!Spec

(* The mapped cells follow from the write and read indexes: reserved cells
   are pending with a listener, written cells not yet read are resolved
   records or initialized texts, and written and read cells are initialized.
   @ref LLP 0151#b12 *)
DReservation == YD!Reservation

(* Every record cell, eager at its row or lazy at its read, finds its
   definitions initialized, and no definition is initialized twice.
   @ref LLP 0151#b12 *)
DDefsReady == YD!DefsReady

(* Each mapped cell holds the item of its ordinal and each initialized
   record cell its own new object.
   @ref LLP 0151#b12 *)
DCellIdentity == YD!CellIdentity

(* Under Service, the mapped behaviour meets weak fairness of Yield, Return,
   Flush and Read of the certificate, whatever Want is.
   @ref LLP 0151#b12 *)
DProducerFair == YD!FiniteProducerFair

(* Under Service and Demand with Want >= NItems, the mapped behaviour also
   meets weak fairness of the certificate Demand of the item ordinals.
   @ref LLP 0151#b12 *)
DDemandFair == YD!FiniteFairSpec

(* Under Service, for every Want: the demand-free completion of B11.
   @ref LLP 0151#b12 *)
DDrained == YD!Drained

(* Under Service and Demand with Want >= NItems: every item cell initializes
   and the request closes.
   @ref LLP 0151#b12 *)
DCompletes == YD!Completes

(* The concrete terminal cell is the certificate terminal cell: it follows
   from the client dispatch of C and the terminal call, not from the server
   close.
   @ref LLP 0151#b13 *)
DDoneCell == YD!DoneCell

(* Under Service and Demand with Want = NItems + 1: every item cell and the
   terminal cell initialize and the request closes.
   @ref LLP 0151#b13 *)
DTerminates == YD!Terminates

(* Under Service and Demand with Want = NItems + 1, the mapped behaviour also
   meets weak fairness of the certificate DemandDone.
   @ref LLP 0151#b13 *)
DDoneFair == YD!FiniteDoneFairSpec

\* The original weak fairness conjuncts, each a property of its own.
\* On DemandRefines their conjunction is equivalent to DDoneFair.

(* Under Service, the mapped weak fairness of the certificate Yield.
   @ref LLP 0151#b12 *)
DFairYield == YD!FairYield

(* Under Service, the mapped weak fairness of the certificate Return.
   @ref LLP 0151#b12 *)
DFairReturn == YD!FairReturn

(* Under Service, the mapped weak fairness of the certificate Flush.
   @ref LLP 0151#b12 *)
DFairFlush == YD!FairFlush

(* Under Service, the mapped weak fairness of the certificate Read.
   @ref LLP 0151#b12 *)
DFairRead == YD!FairRead

(* Under Service and Demand with Want >= NItems, the mapped weak fairness
   of the certificate Demand.
   @ref LLP 0151#b12 *)
DFairDemand == YD!FairDemand

(* Under Service and Demand with Want = NItems + 1, the mapped weak
   fairness of the certificate DemandDone.
   @ref LLP 0151#b13 *)
DFairDone == YD!FairDone
=============================================================================
