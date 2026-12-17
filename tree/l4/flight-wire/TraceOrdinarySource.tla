---- MODULE TraceOrdinarySource ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Model(i) == <<i,"model">>
Left == R.first = 1

\* @ref LLP 0107#b4
OrdinaryOwner ==
  /\ R.first \in {1,2}
  /\ R.rows = IF Left
        THEN <<Model(0), <<3,"prefix">>, <<4,"data">>, <<5,"text">>, Model(1), Model(2), Model(6)>>
        ELSE <<Model(0), <<3,"data">>, <<4,"text">>, Model(2), <<6,"prefix">>, Model(1), Model(5)>>
  /\ R.paths = IF Left
        THEN <<"$3","$4","$5","$@6","$1:nested:shared">>
        ELSE <<"$6","$3","$4","$@5","$2:items:0">>

\* @ref LLP 0112#b16
OrdinaryService ==
  LET a == R.first
      b == 3-a IN
  /\ R.returns = [i \in 1..4 |-> ~R.pressure]
  /\ R.drained = IF R.pressure THEN 3 ELSE 0
  /\ R.stages = << <<0>>, <<0,a>>, <<0,a,b>>, <<0,a,b,a+2,b+2>> >>
  /\ R.aliases = [i \in 1..6 |-> TRUE]
====
