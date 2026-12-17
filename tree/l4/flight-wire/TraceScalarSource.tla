---- MODULE TraceScalarSource ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Slots == [i \in DOMAIN R.ids |-> i]
Pending == SelectSeq(Slots, LAMBDA i : R.pressure /\ R.ids[i] > 1)
Before(i,j) == R.ids[i] < R.ids[j] \/ (R.ids[i] = R.ids[j] /\ i < j)
Rank(i) == 1 + Cardinality({j \in DOMAIN Pending : Before(Pending[j], i)})
Ordinal(i) == Cardinality({j \in 1..i : R.ids[j] = R.ids[i]})

\* @ref LLP 0173#b12
Latched ==
  R.samples = IF R.pressure
    THEN << <<1,FALSE>>, <<0,FALSE>> >> \o [j \in 1..(R.imports-1) |-> <<j+1,TRUE>>]
    ELSE [j \in 1..R.imports |-> <<j,TRUE>>] \o << <<0,TRUE>> >>

\* @ref LLP 0173#b12
Listeners ==
  /\ Len(R.waits) = Len(Pending)
  /\ Len(R.wakes) = Len(Pending)
  /\ \A j \in DOMAIN Pending :
       LET i == Pending[j] IN
       /\ R.waits[j] = <<i, R.ids[i], j, Ordinal(i)>>
       /\ R.wakes[Rank(i)] = <<i, R.ids[i], Len(Pending) - Rank(i)>>

\* @ref LLP 0173#b12
Release ==
  R.releases = << <<Len(Pending), IF Len(Pending) = 0 THEN 0 ELSE 1>> >>
====
