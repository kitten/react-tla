---- MODULE TraceValueArrival ----
EXTENDS Naturals, Sequences, FlightRowReady
CONSTANT Samples
VARIABLE idx
Start == idx \in DOMAIN Samples
Hold == UNCHANGED idx
S == Samples[idx]
Rows == S.rows
IDs == {Rows[i] : i \in DOMAIN Rows}
IsMap == S.kind \in {"map", "waiting"}
IsError == S.kind = "error"
Lost == S.kind = "stranded" /\ S.early /\ 1 \in IDs
Graph == [r \in 0..2 |-> IF r = 0 THEN {1} ELSE IF r = 1 /\ IsMap THEN {2} ELSE {}]
Leaves == {r \in 1..2 : CanCommit(EmptyView(0..2), IDs, Graph, r)}
Inputs == Leaves \cup {r \in 1..2 : CanCommit([ready |-> Leaves], IDs, Graph, r)}
Paid == ~IsError /\ ~Lost /\ CanCommit([ready |-> Inputs], IDs, Graph, 0)
Dispatched == SelectSeq(S.plan, LAMBDA r : r.boundary <= S.pos)
Authored == IsError /\ 0 \in IDs

\* @ref LLP 0100#b4
RowDependency ==
  /\ Rows = [i \in DOMAIN Dispatched |-> Dispatched[i].id]
  /\ S.count <= 1
  /\ S.outcome = "value" <=> Paid /\ S.requested
  /\ (S.status = "fulfilled") <=> Paid /\ S.requested
  /\ (0 \in IDs /\ S.requested /\ ~Paid /\ ~IsError /\ (~S.eof \/ Lost)) => S.status = "blocked"

\* @ref LLP 0099#b4
TerminalOutcome ==
  LET broken == S.eof /\ ~Paid /\ ~Lost /\ ~Authored
  IN /\ S.outcome = CASE ~S.requested -> "none"
                          [] Authored -> "authored"
                          [] broken -> "transport"
                          [] Paid -> "value"
                          [] OTHER -> "none"
     /\ S.count = (IF S.outcome = "none" THEN 0 ELSE 1)
     /\ (Authored \/ (broken /\ (S.requested \/ 0 \notin IDs))) => S.status = "rejected"
     /\ (0 \in IDs /\ ~S.requested /\ ~IsError) => S.status = "resolved_model"
====
