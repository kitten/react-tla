---- MODULE LifetimeMatch ----
EXTENDS Naturals, Sequences, FiniteSets

\* @ref LLP 0442#b1
\* "-" represents the null key. Empty strings remain explicit keys.
Absent == "-"
Row(key, kind) == [key |-> key, kind |-> kind]
Hole == Row(Absent, "hole")
Group(kind, key, target, single, hidden, children) ==
  [ancestor |-> Absent, kind |-> kind, key |-> key, target |-> target, single |-> single,
   hidden |-> hidden, children |-> children]
Within(ancestor, g) == [g EXCEPT !.ancestor = ancestor]

Unique(rows) ==
  \A i, j \in DOMAIN rows :
    i # j /\ rows[i].key # Absent => rows[i].key # rows[j].key

\* A single element scans for the first equal key before testing the type.
\* In an array, slot numbers include empty positions.
Matches(a, b) ==
  /\ a.key = b.key
  /\ (b.key # Absent \/ b.single \/ a.slot = b.slot)

Compatible(born, kind) ==
  born = kind \/ (kind = "lazy" /\ born = "direct")

First(indices) ==
  IF indices = {} THEN 0 ELSE CHOOSE i \in indices : \A j \in indices : i <= j

\* Keep the original element type across direct -> lazy -> direct.
Origin(old, child) ==
  LET indices == {i \in DOMAIN old : Matches(old[i], child)}
      first == First(indices)
  IN IF first = 0 THEN 0
     ELSE IF Compatible(old[first].kind, child.kind) THEN first ELSE 0
====
