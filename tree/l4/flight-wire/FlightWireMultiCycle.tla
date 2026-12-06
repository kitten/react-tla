----------------------- MODULE FlightWireMultiCycle -------------------------
EXTENDS Naturals
CONSTANTS Petals, SideOwner, ProbeBudget
VARIABLES s, probes

Root == 1
Arms == 2..(Petals+1)
Side == Petals+2
Rows == {Root} \cup Arms \cup (IF SideOwner = 0 THEN {} ELSE {Side})
Edges == {<<Root,i>> : i \in Arms} \cup {<<i,Root>> : i \in Arms}
         \cup (IF SideOwner = 0 THEN {} ELSE {<<SideOwner,Side>>})
Authored == [e \in Edges |-> e[2]]

Initial == [retained |-> {}, parsed |-> {}, demand |-> FALSE,
            attached |-> {}, batch |-> {}, slots |-> [e \in Edges |-> 0],
            noticed |-> FALSE, final |-> FALSE]
Missing(x) == {e \in Edges : x.slots[e] = 0}
Ready(x,i) == i \in x.parsed /\ ~\E e \in Missing(x) : e[1] = i
RECURSIVE Reaches(_, _, _, _)
Reaches(edges, from, to, remaining) ==
  from = to \/
    (remaining > 0 /\ \E e \in edges :
      e[1] = from /\ Reaches(edges, e[2], to, remaining-1))
Returns(edges,e) == Reaches(edges, e[2], e[1], Side)

CanParse(x,i) ==
  /\ x.batch = {}
  /\ i \in x.retained \ x.parsed
  /\ (i = Root /\ x.demand) \/ (\E e \in x.attached : e[2] = i)
Parse(x,i,y) ==
  /\ CanParse(x,i)
  /\ LET incoming == {e \in x.attached : e[2] = i}
         outgoing == {e \in Edges : e[1] = i}
     IN y = [x EXCEPT !.parsed = @ \cup {i},
                        !.batch = incoming,
                        !.attached = (@ \ incoming) \cup outgoing]
Classify(x,e,y) ==
  /\ e \in x.batch
  /\ IF Returns(x.attached,e)
        THEN y = [x EXCEPT !.batch = @ \ {e}, !.slots[e] = e[2]]
        ELSE y = [x EXCEPT !.batch = @ \ {e}, !.attached = @ \cup {e}]
CanWake(x,e) == e \in x.attached /\ Ready(x,e[2])
Wake(x,e,y) ==
  /\ CanWake(x,e)
  /\ y = [x EXCEPT !.attached = @ \ {e}, !.slots[e] = e[2]]
Runnable(x) ==
  x.batch # {} \/ (\E i \in Rows : CanParse(x,i)) \/ (\E e \in Edges : CanWake(x,e))

Receive(x,i,y) ==
  /\ ~Runnable(x) /\ i \notin x.retained
  /\ y = [x EXCEPT !.retained = @ \cup {i}]
Demand(x,y) ==
  /\ ~Runnable(x) /\ ~x.demand
  /\ y = [x EXCEPT !.demand = TRUE]
Notice(x,y) ==
  /\ ~Runnable(x) /\ Ready(x,Root) /\ ~x.noticed
  /\ y = [x EXCEPT !.noticed = TRUE]
Observe(x,y) ==
  /\ ~Runnable(x) /\ Ready(x,Root) /\ x.retained = Rows /\ ~x.final
  /\ y = [x EXCEPT !.final = TRUE]
Offer(x,y) ==
  \/ Demand(x,y) \/ Notice(x,y) \/ Observe(x,y)
  \/ \E i \in Rows : Receive(x,i,y) \/ Parse(x,i,y)
  \/ \E e \in Edges : Classify(x,e,y) \/ Wake(x,e,y)

Init == /\ s = Initial /\ probes = ProbeBudget
Next ==
  \/ /\ Offer(s,s') /\ UNCHANGED probes
  \/ /\ probes > 0 /\ probes' = probes-1 /\ UNCHANGED s
Spec == Init /\ [][Next]_<<s,probes>>

\* @ref LLP 0093#b16
AcyclicAttached ==
  \A e \in s.attached : ~Returns(s.attached,e)

\* @ref LLP 0093#b16
StableMultiSlots ==
  \A e \in Edges : s.slots[e] # 0 =>
    /\ e[1] \in s.parsed /\ e[2] \in s.parsed
    /\ s.slots[e] = Authored[e]

\* @ref LLP 0093#b16
NoStrandedMulti ==
  (s.demand /\ s.retained = Rows /\ ~Runnable(s)) =>
    Ready(s,Root) /\ s.slots = Authored

\* @ref LLP 0093#b16
MultiObservation ==
  (s.final \/ (s.noticed /\ SideOwner = 0)) => s.slots = Authored
=============================================================================
