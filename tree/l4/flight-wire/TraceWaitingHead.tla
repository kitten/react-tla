---- MODULE TraceWaitingHead ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Count == R.n+2
Failure == "Connection closed."

\* @ref LLP 0163#b9
WaitOrder ==
  /\ R.samples = [i \in 1..R.limit |-> IF i = 5 THEN Count ELSE 0]
  /\ R.limit = 5 =>
      /\ R.seen = [i \in 1..Count |-> <<i-1, IF i = Count THEN "done" ELSE i-1>>]
      /\ R.last = "done"

\* @ref LLP 0108#b11
TransportDebt ==
  R.limit < 5 =>
    /\ R.seen = [i \in 1..Count |-> <<i-1, Failure>>]
    /\ R.last = Failure
====
