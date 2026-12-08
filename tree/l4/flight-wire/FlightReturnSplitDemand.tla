----------------------- MODULE FlightReturnSplitDemand -----------------------
\* LLP 0152 B11: the block runs of FlightReturnDemand with a split consumer.
\* SCall is next() alone: it reserves a cell with no listener past the write
\* index, or returns the written cell as it is. SThen(c) is a then on the
\* cell of ordinal c, at any later time: with a resolve handler it adds the
\* listener of a reserved cell, and any first then initializes a resolved
\* cell. A row that resolves a reserved cell initializes it only when the
\* cell has a listener (SAbsorb). The client of FlightReturnDemand, its
\* consumer and DSpec are unchanged: their reserved cells always have a
\* listener. RS maps SplitSpec to FlightReturnSplitCertificate by the mapping
\* of RD. Liveness needs three separate obligations: SService (transport),
\* SCallsC and SHandlersC. A pass covers only the finite profiles.
EXTENDS FlightReturnDemand

\* Write a resolved cell at the write index: into a reserved cell with no
\* listener, or as a new cell.
Resolve(k) ==
  IF cw < Len(cl) THEN [cl EXCEPT ![cw + 1].st = "resolved", ![cw + 1].row = k]
  ELSE Append(cl, [st |-> "resolved", row |-> k, val |-> 0, lis |-> FALSE])
\* A reserved cell with a listener at the write index.
Waiting == cw < Len(cl) /\ cl[cw + 1].lis

\* The client reads regular entry k. Absorb of FlightReturnDemand, with the
\* listener of a reserved record or terminal cell as the condition of the
\* eager initialization.
SAbsorb(k) ==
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
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k,
                                       ![cw + 1].val = Fresh]
                   /\ alloc' = Fresh
                   /\ cbad' = (cbad \/ ~ReadyC(k))
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED <<alloc, cbad>>
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, chk, wst>>
    [] k = Writer ->
         /\ wst' = IF wst = "none" THEN "resolved" ELSE wst
         /\ UNCHANGED <<cl, cw, cr, alloc, chk, cbad>>
    [] k = Done ->
         /\ IF Waiting
              THEN /\ cl' = [cl EXCEPT ![cw + 1].st = "init", ![cw + 1].row = k]
                   /\ wst' = Settle(wst)
              ELSE /\ cl' = Resolve(k)
                   /\ UNCHANGED wst
         /\ cw' = cw + 1
         /\ UNCHANGED <<cr, alloc, chk, cbad>>
    [] OTHER -> UNCHANGED cvars

SClientStep ==
  IF Len(dec') = Len(dec) + 1 THEN SAbsorb(dec'[Len(dec')]) ELSE UNCHANGED cvars
SLift(Act) == Act /\ SClientStep

SCall ==
  /\ cr < Want
  /\ cl' = IF cr < Len(cl) THEN cl
           ELSE Append(cl, [st |-> "pending", row |-> 0, val |-> 0, lis |-> FALSE])
  /\ cr' = cr + 1
  /\ UNCHANGED <<cw, alloc, chk, cbad, wst>>
SThen(c) ==
  /\ c <= cr
  /\ CASE cl[c].st = "pending" /\ ~cl[c].lis ->
            /\ cl' = [cl EXCEPT ![c].lis = TRUE]
            /\ UNCHANGED <<alloc, cbad, wst>>
       [] cl[c].st = "resolved" /\ cl[c].row = Done ->
            /\ cl' = [cl EXCEPT ![c].st = "init"]
            /\ wst' = Settle(wst)
            /\ UNCHANGED <<alloc, cbad>>
       [] cl[c].st = "resolved" ->
            /\ cl' = [cl EXCEPT ![c].st = "init", ![c].val = Fresh]
            /\ alloc' = Fresh
            /\ cbad' = (cbad \/ ~ReadyC(cl[c].row))
            /\ UNCHANGED wst
       [] OTHER -> FALSE
  /\ UNCHANGED <<cw, cr, chk>>
SplitNext == SLift(JobNext) \/ ((SCall \/ \E c \in 1 .. Want : SThen(c)) /\ UNCHANGED vars)
SplitSpec == DInit /\ [][SplitNext]_dvars

\* Service of FlightReturnDemand, with the split client step.
SService ==
  /\ WF_dvars(SLift(StartRender)) /\ WF_dvars(SLift(Call)) /\ WF_dvars(SLift(RootRow))
  /\ WF_dvars(SLift(Push)) /\ WF_dvars(SLift(Pipe /\ ~InJob))
  /\ WF_dvars(SLift(Begin /\ ~InJob)) /\ WF_dvars(SLift(HintEntry))
  /\ WF_dvars(SLift(HintDone)) /\ WF_dvars(SLift(RegEntry)) /\ WF_dvars(SLift(RegDone))
  /\ WF_dvars(SLift(End)) /\ WF_dvars(SLift(Drain /\ ~InJob)) /\ WF_dvars(SLift(Read))
\* The consumer program makes each of its Want calls.
SCallsC == WF_dvars(SCall /\ UNCHANGED vars)
\* It attaches a resolve handler to each called cell.
SHandlersC == \A c \in 1 .. Want : WF_dvars(SThen(c) /\ UNCHANGED vars)
SServiceSpec == SplitSpec /\ SService
SCallSpec == SplitSpec /\ SService /\ SCallsC
SHandlerSpec == SplitSpec /\ SService /\ SHandlersC
SUnservedSpec == SplitSpec /\ SCallsC /\ SHandlersC
SFairSpec == SplitSpec /\ SService /\ SCallsC /\ SHandlersC

RS == INSTANCE FlightReturnSplitCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- {0}, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- Min(cw, NItems), ri <- cr, objs <- alloc, bad <- cbad,
        tc <- DDone, wch <- wst

(* Under the mapping RS, every behaviour of SplitSpec is a behaviour of
   SSpec of FlightReturnSplitCertificate. Calls, handlers and rows
   interleave in every order.
   @ref LLP 0152#b11 *)
RSRefines == RS!SSpec

(* The concrete cells meet SReservation under RS.
   @ref LLP 0152#b11 *)
RSMReservation == RS!SReservation

(* The concrete terminal cell meets SDoneCell under RS.
   @ref LLP 0152#b11 *)
RSMDoneCell == RS!SDoneCell

(* The concrete writer chunk and terminal cell meet SWriterReady under RS.
   @ref LLP 0152#b11 *)
RSMWriterReady == RS!SWriterReady

(* The concrete client meets SDefsReady under RS.
   @ref LLP 0152#b11 *)
RSMDefsReady == RS!SDefsReady

(* The concrete objects meet SCellIdentity under RS.
   @ref LLP 0152#b11 *)
RSMCellIdentity == RS!SCellIdentity

(* Under SService, SCallsC and SHandlersC with Want = NItems + 1: every
   cell and chunk U initialize.
   @ref LLP 0152#b14 *)
RSMTerminates == RS!STerminates

(* Under SService alone: the demand-free completion of SDrained.
   @ref LLP 0152#b14 *)
RSMDrained == RS!SDrained

(* Under the same three obligations, the mapped behaviour meets the three
   obligations of the certificate, in the checked reading of ENABLED.
   @ref LLP 0152#b14 *)
RSMFair == RS!SFullSpec

(* Under SService alone, it meets the transport obligation.
   @ref LLP 0152#b14 *)
RSMTransport == RS!STransportSpec
=============================================================================
