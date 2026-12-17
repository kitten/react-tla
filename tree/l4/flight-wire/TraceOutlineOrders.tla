---- MODULE TraceOutlineOrders ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
First == R.first = 1
Nested == R.kind = "nested"

\* @ref LLP 0125#b5
TwoWriters ==
  /\ R.first \in {1,2}
  /\ Nested =>
     /\ R.rows = IF First THEN <<0,4,3,1,5,2>> ELSE <<0,3,4,2,5,1>>
     /\ R.paths = IF First
          THEN <<"$Q3","$W4","$4:0","$4:1","$W5","$3:0:1","$4:1","$4:0">>
          ELSE <<"$Q5","$2:s","$3:1","$3:0","$W3","$W4","$3:1","$3:0">>

\* @ref LLP 0117#b5
NestedIdentity ==
  Nested => R.same /\ R.aliases = [i \in 1..6 |-> TRUE]

\* @ref LLP 0096#b4
ConstructorHome ==
  ~Nested =>
    LET m == R.kind = "Map"
        dest == IF m THEN "$Q3" ELSE "$W3" IN
    /\ R.kind \in {"Map","Set"}
    /\ R.same = ~First
    /\ R.rows = IF First THEN <<0,3,1,4,2>> ELSE <<0,3,2,1>>
    /\ R.paths = IF First THEN <<dest,IF m THEN "$Q4" ELSE "$W4">>
                          ELSE <<"$2:collection",dest>>
====
