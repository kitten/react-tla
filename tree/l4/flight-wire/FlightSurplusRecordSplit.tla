-------------------------- MODULE FlightSurplusRecordSplit --------------------------
\* LLP 0155 B14: the record composition of LLP 0155 B11, with pv, under
\* the projection onto the split certificate of LLP 0153 B11. A pass covers
\* only the finite profiles.
EXTENDS FlightSurplusRecordReturn, FlightSurplusSplitProjection

PInit == CInit /\ pv = PVal
PNext == CNext /\ pv' = PVal'
PSpec == PInit /\ [][PNext]_<<zvars, pv>>

\* pv is a function of zvars, so fairness on zvars is fairness of the step.
PW(Stp) == WF_zvars(Stp)
\* Transport: the Service steps of FlightRecordReturnDemand, lifted.
PService ==
  /\ PW(CLift(StartRender)) /\ PW(CLift(Call)) /\ PW(CLift(RootRow)) /\ PW(CLift(Push))
  /\ PW(CLift(Pipe /\ ~InJob)) /\ PW(CLift(Begin /\ ~InJob)) /\ PW(CLift(HintEntry))
  /\ PW(CLift(HintDone)) /\ PW(CLift(RegEntry)) /\ PW(CLift(RegDone)) /\ PW(CLift(End))
  /\ PW(CLift(Drain /\ ~InJob)) /\ PW(CLift(Read))
\* The controller: every wake ends and every turn of the close loop runs.
PClient == PW(SC!QLoop /\ UNCHANGED dvars) /\ PW(SC!QEndWake /\ UNCHANGED dvars)
\* Calls: next() through the terminal ordinal. No surplus call is owed.
PCalls == PW(SC!QCall /\ Len(qsites) <= NItems /\ UNCHANGED dvars)
\* Attachments: a then on the cell of each call through the terminal
\* ordinal. No then on a surplus site is owed.
PThens == \A k \in 1 .. NItems + 1 : PW(k <= Len(qsites) /\ SC!QThen(k) /\ UNCHANGED dvars)
PFairSpec == PSpec /\ PService /\ PClient /\ PCalls /\ PThens

(* Under the projection PS, every behaviour of the surplus composition is a
   behaviour of the split certificate SSpec of LLP 0153 B11.
   @ref LLP 0155#b14 *)
SplitRefines == PS!SSpec

(* The listener rule of the rows, ListenerStep of SListenerLaw of LLP 0153
   B11, holds on the projection of every step.
   @ref LLP 0155#b14 *)
SplitListener == [][PS!ListenerStep]_<<zvars, pv>>

(* The five split invariants of LLP 0153 B11 hold on the projection.
   @ref LLP 0155#b14 *)
SplitLaws ==
  /\ PS!SReservation /\ PS!SDoneCell /\ PS!SWriterReady /\ PS!SDefsReady
  /\ PS!SCellIdentity

(* Under the transport, controller, call and attachment obligations of the
   composition: STerminates of LLP 0153 B11 on the projection.
   @ref LLP 0155#b14 *)
SplitTerminates == PS!STerminates
=============================================================================
