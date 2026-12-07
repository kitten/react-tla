-------------------- MODULE FlightRecordReturnSplitDemand ---------------------
\* LLP 0153 B11 and LLP 0154 B11: the split consumer SplitSpec of
\* FlightRecordReturnDemand under the mapping of QD, now to
\* FlightRecordReturnSplitCertificate. SCall maps to SDemand or SDemandDone
\* and SThen(c) to SAttach(c) or SAttachDone. Every other concrete step
\* maps as in QD, and a step that changes no mapped variable is a stutter.
\* Liveness needs three separate obligations: Service (transport), SCallsC
\* and SHandlersC. A pass covers only the finite profiles.
EXTENDS FlightRecordReturnDemand

QS == INSTANCE FlightRecordReturnSplitCertificate WITH
        it <- YIt, nid <- YNid, debt <- YDebt, dd <- YDd, q <- YQ,
        wire <- YWire, closed <- YClosed, rd <- Len(dec), chunk <- DChunk,
        cells <- DCells, wi <- Min(cw, NItems), ri <- cr, objs <- alloc, bad <- cbad,
        tc <- DDone, wch <- wst, wrefs <- DWrefs, xch <- DXch, tval <- tobj

\* The consumer program makes each of its Want calls.
SCallsC == WF_dvars(SCall /\ UNCHANGED vars)
\* It attaches a resolve handler to each called cell.
SHandlersC == \A c \in 1 .. Want : WF_dvars(SThen(c) /\ UNCHANGED vars)
SServiceSpec == SplitSpec /\ Service
SCallSpec == SplitSpec /\ Service /\ SCallsC
SHandlerSpec == SplitSpec /\ Service /\ SHandlersC
SUnservedSpec == SplitSpec /\ SCallsC /\ SHandlersC
SFairSpec == SplitSpec /\ Service /\ SCallsC /\ SHandlersC

(* Under the mapping QS, every behaviour of SplitSpec is a behaviour of
   SSpec. Calls, handlers and rows interleave in every order.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSRefines == QS!SSpec

(* The concrete cells meet SReservation under QS.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMReservation == QS!SReservation

(* The concrete terminal cell meets SDoneCell under QS.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMDoneCell == QS!SDoneCell

(* The concrete writer chunk, return definitions and terminal value meet
   SWriterReady under QS.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMWriterReady == QS!SWriterReady

(* The concrete client meets SDefsReady under QS.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMDefsReady == QS!SDefsReady

(* The concrete objects meet SCellIdentity under QS.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMCellIdentity == QS!SCellIdentity

(* Under Service, SCallsC and SHandlersC with Want = NItems + 1: every
   cell, chunk U and the return definitions initialize.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMTerminates == QS!STerminates

(* Under Service alone: the demand-free completion of SDrained.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMDrained == QS!SDrained

(* Under the same three obligations, the mapped behaviour meets the three
   obligations of the certificate.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMFair == QS!SFullSpec

(* Under Service alone, it meets the transport obligation.
   @ref LLP 0153#b11
   @ref LLP 0154#b11 *)
QSMTransport == QS!STransportSpec
=============================================================================
