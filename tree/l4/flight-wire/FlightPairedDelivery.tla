---- MODULE FlightPairedDelivery ----
EXTENDS Naturals

\* Offsets are zero-based, half-open. Each callback owns a fresh allocation.
\* The first byte frame starts after the 38-byte prefix or the prefix
\* plus the 100-byte object group. Each frame has a 5-byte header and
\* two payload bytes. Extra cuts include the endpoints and header cuts.
VARIABLES first, cut, cursor
vars == <<first, cut, cursor>>
Frames == {first, first+7}
Cuts == Frames \cup {cut, 156}
NextEnd == CHOOSE n \in Cuts : n > cursor /\ \A m \in Cuts : m > cursor => n <= m
Init == /\ first \in {38, 138} /\ cut \in 0..156 /\ cursor = 0
Deliver ==
  /\ cursor < 156
  /\ cursor' = NextEnd
  /\ UNCHANGED <<first, cut>>
Spec == Init /\ [][Deliver]_vars /\ WF_vars(Deliver)

\* On a partial payload or an exact end, enqueue transfers the entire
\* callback allocation. If a suffix follows the payload React copies.
Transfers(start) == start+5 < NextEnd /\ NextEnd <= start+7

\* @ref LLP 0259#b1 @invariant INV-PAIRED-DELIVERY-EXCLUSIVE
Exclusive ==
  IF cursor = 156 THEN TRUE
  ELSE /\ NextEnd > cursor /\ NextEnd <= 156
       /\ \A start \in Frames : Transfers(start) => cursor >= start

\* @ref LLP 0259#b1
Delivered == <>(cursor = 156)
====
