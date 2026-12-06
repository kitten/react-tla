---- MODULE OrderedSequenceView ----
EXTENDS Integers, Sequences

\* The terminal owns ordinal n+1 but is not an item.
Items(n) == 1..n
Ordinals(n) == 1..(n+1)
Empty == [ready |-> {}, log |-> <<>>]
Owner(s) == Len(s.log) + 1
Grant(s, batch) == [s EXCEPT !.ready = @ \cup batch]
Record(s, ordinal, value) ==
  [s EXCEPT !.log = Append(@, <<ordinal, value>>)]
CanPublish(s, n) == Owner(s) \in Ordinals(n) \cap s.ready
Completed(s, n) == Len(s.log) = n+1
Observation(s, n) ==
  [items |-> [i \in Items(n) |-> s.log[i][2]], terminal |-> s.log[n+1][2]]

====
