----------------------- MODULE FlightRejectingXReceipt -----------------------
\* LLP 0140: complete receipt of FlightRejectingXFlush under producer, flush
\* and dispatch fairness. Calls are demand and have no fairness. The proof
\* for every finite size is the measure argument in LLP 0140 B3-B5. These
\* profiles are regressions, not the proof and not a Q60 bound.
EXTENDS FlightRejectingXFlush

ASSUME Fault = "none"

\* The concrete framing exception: the last row of a complete word is an
\* item after E. If that item is the empty string, no framing theorem
\* dispatches it (LLP 0136 B5).
FinalOwed ==
  /\ prod = N + 1 /\ reg = <<>> /\ err = <<>>
  /\ owed >= 1 /\ rx + 1 = Len(wire)
DispatchServed == Dispatch /\ ~FinalOwed

Service == WF_vars(Produce) /\ WF_vars(Flush)
FairSpec == Spec /\ Service /\ WF_vars(Dispatch)
ExceptionSpec == Spec /\ Service /\ WF_vars(DispatchServed)

\* Work left for producer, flush and dispatch steps, and demand left for calls.
Work == 3 * (N + 1 - prod) + 2 * (Len(reg) + Len(err)) + (Len(wire) - rx)
Demand == (DA - calls["A"]) + (DB - calls["B"])

Complete == prod = N + 1 /\ reg = <<>> /\ err = <<>> /\ rx = Len(wire)

\* Each service step lowers Work and keeps Demand. Each call lowers Demand
\* and keeps Work. So a behaviour has finitely many non-stuttering steps.
\* @ref LLP 0140#b3
Measure ==
  /\ [](Work \in Nat /\ Demand \in Nat)
  /\ [][ /\ (Produce \/ Flush \/ Dispatch) => Work' < Work /\ Demand' = Demand
         /\ (\E r \in Readers : Call(r)) => Demand' < Demand /\ Work' = Work
       ]_vars

\* @ref LLP 0140#b4
CompleteReceipt == <>[]Complete

\* Without the dispatch of a final owed item, the rest is still received.
\* @ref LLP 0140#b4
ReceiptToFinal == <>[](prod = N + 1 /\ reg = <<>> /\ err = <<>> /\ (rx = Len(wire) \/ FinalOwed))

\* At complete receipt the client is closed and no cell is pending.
\* @ref LLP 0140#b5
CompleteSettles ==
  Complete =>
    /\ closed /\ itemsIn = N /\ wAtE = N - owed /\ Len(buf) = F + owed
    /\ \A i \in 1 .. Len(buf) : buf[i] # Pend

\* Every issued call site, bound or done, reaches a settled outcome and
\* keeps it.
\* @ref LLP 0140#b5
IssuedSettle ==
  \A r \in Readers : \A i \in 1 .. D(r) :
    (i \in Sites(r)) ~> [](i \in Sites(r) /\ Obs(r, i) # Pend)
=============================================================================
