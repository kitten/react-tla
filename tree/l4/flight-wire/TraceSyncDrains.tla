---- MODULE TraceSyncDrains ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Items == [i \in 1..R.n |-> <<"a","u","b","a">>[1+((i-1)%4)]]
Rest == IF R.n=0 THEN <<>> ELSE Tail(Items)
Calls ==
  /\ R.calls = <<IF R.self THEN "iterator" ELSE "factory","iterator">>
                 \o [i \in 1..(R.n+1) |-> "next"]
  /\ R.before = IF R.late THEN R.n+3 ELSE 0
  /\ R.first = IF R.n=0 THEN "end" ELSE "a"

\* @ref LLP 0131#b7
SelfCursor ==
  R.self => Calls /\ R.common /\ R.other = Rest /\ R.rest = <<>> /\ R.again = <<>>

\* @ref LLP 0132#b6
DistinctCursor ==
  ~R.self => Calls /\ ~R.common /\ R.other = Items /\ R.rest = Rest /\ R.again = Items
====
