------------------------- MODULE FlightWireDeferred -------------------------
EXTENDS Naturals, FiniteSets
CONSTANTS ReturningInner, ProbeBudget
VARIABLES s, probes

\* Handler identities, not wire IDs. One destination per waiting handler here.
Anchor == 1
Reader == 2
Inner == 3
Writer == 4
Handlers == 1..4
Refs == {Anchor, Reader} \cup (IF ReturningInner THEN {Inner} ELSE {})

Initial == [available |-> {}, unpaid |-> Refs,
            target |-> [h \in Refs |-> IF h = Anchor THEN Writer
                                       ELSE IF h = Reader THEN Anchor ELSE Reader],
            slots |-> [h \in Refs |-> 0], selected |-> FALSE]
Ready(x,h) == h \in x.available /\ h \notin x.unpaid
Edges(x) == {<<h,x.target[h]>> : h \in x.unpaid \cap x.available}
RECURSIVE Reaches(_, _, _, _)
Reaches(edges, u, v, fuel) ==
  u = v \/ (fuel > 0 /\ \E e \in edges :
    e[1] = u /\ Reaches(edges,e[2],v,fuel-1))
Returns(x,h,t) == Reaches(Edges(x) \ {<<h,x.target[h]>>},t,h,Writer)
CutsInner(x) == Returns(x,Reader,Inner)

\* The anchor slot holds the cursor for the inner payload. The reader maps
\* the inner shell, not the cursor or the destination's authored oracle.
Payload(h) == 10+h
Write(x,h,v) == [x EXCEPT !.unpaid = @ \ {h}, !.slots[h] = v]
CanAdvance(x,h) ==
  /\ h \in x.unpaid /\ h \in x.available
  /\ Ready(x,x.target[h])
Advance(x,h,y) ==
  /\ CanAdvance(x,h)
  /\ IF h = Reader /\ x.target[h] = Anchor
     THEN LET inner == x.slots[Anchor] IN
          /\ inner = Inner
          /\ y = IF inner \in x.available /\ (Ready(x,inner) \/ CutsInner(x))
                 THEN [Write(x,h,Payload(inner)) EXCEPT !.selected = TRUE]
                 ELSE [x EXCEPT !.target[h] = inner, !.selected = TRUE]
     ELSE y = Write(x,h,IF h = Anchor THEN Inner ELSE Payload(x.target[h]))
Receive(x,h) ==
  LET z == [x EXCEPT !.available = @ \cup {h}] IN
  IF h = Inner /\ Reader \in z.unpaid /\ z.target[Reader] = Inner /\ CutsInner(z)
  THEN Write(z,Reader,Payload(Inner))
  ELSE z
Offer(x,y) ==
  \/ \E h \in Handlers \ x.available : y = Receive(x,h)
  \/ \E h \in Refs : Advance(x,h,y)

\* A move can consume the anchor cursor even when no own key would be
\* consumed by a concrete splice. The finite cursor is a premise.
Rank(x) == Cardinality(Handlers \ x.available) +
           2*Cardinality(x.unpaid) + (IF x.selected THEN 0 ELSE 1)
Authored(h) == CASE h = Anchor -> Inner [] h = Reader -> 13 [] OTHER -> 12

Init == /\ s = Initial /\ probes = ProbeBudget
Next ==
  \/ /\ Offer(s,s') /\ UNCHANGED probes
  \/ /\ probes > 0 /\ probes' = probes-1 /\ UNCHANGED s
Spec == Init /\ [][Next]_<<s,probes>>

\* @ref LLP 0093#b17
WriterBeforeRead == s.selected => Anchor \notin s.unpaid /\ s.slots[Anchor] = Inner

\* @ref LLP 0093#b17
DeferredValues ==
  \A h \in Refs : IF h \in s.unpaid THEN s.slots[h] = 0 ELSE s.slots[h] = Authored(h)

\* @ref LLP 0093#b17
MigratedDAG == \A h \in s.unpaid \cap s.available : ~Returns(s,h,s.target[h])

\* @ref LLP 0093#b17
MigratedProgress ==
  (s.available = Handlers /\ s.unpaid # {}) => (\E h \in Refs : CanAdvance(s,h))

\* @ref LLP 0093#b17
ConsumesRank == [][Offer(s,s') => Rank(s') < Rank(s)]_<<s,probes>>
=============================================================================
