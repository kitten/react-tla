-------------------------- MODULE FlightYieldDemand --------------------------
\* LLP 0151 B12: the blocks of FlightPublicationBlocks with a client iterator
\* and a consumer that calls next() Want times. The client keeps its own cell
\* array, write and read indexes, object counter and set of initialized
\* definitions, updated from the entries it reads; none of it is derived
\* from dec. YD maps this state to FlightYieldCertificate with demand. The
\* producer, transport and decoder steps are those of FlightPublicationBlocks.
\* A pass covers only the finite profiles.
EXTENDS FlightPublicationBlocks

CONSTANT Want \* next() calls of the consumer program, for ordinals 1 .. Want
ASSUME Want \in 0 .. NItems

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
    [] OTHER -> UNCHANGED cvars

\* Only Read appends to dec. Every other step leaves the client unchanged.
ClientStep ==
  IF Len(dec') = Len(dec) + 1 THEN Absorb(dec'[Len(dec')]) ELSE UNCHANGED cvars

\* The consumer calls next(): it reserves a cell with a listener past the
\* write index, or reads the written cell, initializing a resolved record to
\* a new object.
Consume ==
  /\ cr < Want
  /\ IF cr < Len(cl)
       THEN IF cl[cr + 1].st = "resolved"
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
DCells == [c \in 1 .. Len(cl) |->
             [st |-> cl[c].st,
              refs |-> IF cl[c].row = 0 THEN {} ELSE CRow(cl[c].row).refs,
              rec |-> IF cl[c].row = 0 THEN 0 ELSE CRow(cl[c].row).job,
              val |-> cl[c].val, lis |-> cl[c].lis]]

YD == INSTANCE FlightYieldCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- {0}, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- cw, ri <- cr, objs <- alloc, bad <- cbad

(* Under the mapping YD, every behaviour of DSpec is a behaviour of the
   safety spec of FlightYieldCertificate with demand. A consumer call is a
   certificate Demand step; the other steps map as in YieldRefines.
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
DProducerFair == YD!ProducerFair

(* Under Service and Demand with Want = NItems, the mapped behaviour also
   meets weak fairness of the certificate Demand.
   @ref LLP 0151#b12 *)
DDemandFair == YD!FairSpec

(* Under Service, for every Want: the demand-free completion of B11.
   @ref LLP 0151#b12 *)
DDrained == YD!Drained

(* Under Service and Demand with Want = NItems: every item cell initializes
   and the request closes.
   @ref LLP 0151#b12 *)
DCompletes == YD!Completes
=============================================================================
