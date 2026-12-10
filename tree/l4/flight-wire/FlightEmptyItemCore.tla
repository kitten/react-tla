------------------------ MODULE FlightEmptyItemCore ------------------------
\* LLP 0180 B7: the queue and cursor statements shared with the live models.
EXTENDS Naturals, Integers, Sequences

Rw(k, x) == [k |-> k, id |-> x, z |-> FALSE, own |-> x]
ItemRow(s, z) == [Rw("item", s) EXCEPT !.z = z]
AppendBinary(w, s, z) == Append(w, ItemRow(s, z))
AppendClose(w, s) == Append(w, Rw("close", s))

AtRow(w, k, x, p) == w[p].k = k /\ w[p].id = x
ClosedHaveClose(w, closed) ==
  \A s \in closed : \E q \in 1 .. Len(w) : AtRow(w, "close", s, q)
CloseAfterItems(w) ==
  \A p, q \in 1 .. Len(w) : w[p].k = "item" /\ AtRow(w, "close", w[p].id, q) => p < q

LengthEnd(i, n, size) == IF i + n > size THEN -1 ELSE i + n
Resume(last, newline) == last + (IF newline THEN 1 ELSE 0)
=============================================================================
