----------------------- MODULE FlightWireMultiCycle -------------------------
EXTENDS Naturals, FiniteSets
CONSTANTS Petals, SideOwner, ProbeBudget
VARIABLES s, probes

Root == 1
Arms == 2..(Petals+1)
Side == Petals+2
Rows == {Root} \cup Arms \cup (IF SideOwner = 0 THEN {} ELSE {Side})
Edges == {<<Root,i>> : i \in Arms} \cup {<<i,Root>> : i \in Arms}
         \cup (IF SideOwner = 0 THEN {} ELSE {<<SideOwner,Side>>})
\* Root.home is inline. Other rows carry one allocated key/leaf pair.
Shell(i) == IF i = Root THEN <<i>> ELSE <<i, i+Side>>
MapShell(e,v) == IF e[2] = Root THEN <<v[1]>> ELSE <<v[1],v[2]>>
Authored == [e \in Edges |-> IF e[2] = Root THEN <<Root>> ELSE <<e[2],e[2]+Side>>]
Select(x,e) == MapShell(e,x.shells[e[2]])
Outgoing(i) == {e \in Edges : e[1] = i}

Initial == [retained |-> {}, parsed |-> {}, demand |-> FALSE,
            attached |-> {}, batch |-> {}, shells |-> [i \in Rows |-> <<>>],
            deps |-> [i \in Rows |-> 0], slots |-> [e \in Edges |-> <<>>],
            noticed |-> FALSE, final |-> FALSE]
Missing(x) == {e \in Edges : x.slots[e] = <<>>}
Ready(x,i) == i \in x.parsed /\ x.deps[i] = 0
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
         outgoing == Outgoing(i)
     IN y = [x EXCEPT !.parsed = @ \cup {i},
                        !.batch = incoming, !.shells[i] = Shell(i),
                        !.deps[i] = Cardinality(outgoing),
                        !.attached = (@ \ incoming) \cup outgoing]
Classify(x,e,y) ==
  /\ e \in x.batch
  /\ IF Returns(x.attached,e)
        THEN y = [x EXCEPT !.batch = @ \ {e}, !.slots[e] = Select(x,e), !.deps[e[1]] = @-1]
        ELSE y = [x EXCEPT !.batch = @ \ {e}, !.attached = @ \cup {e}]
CanWake(x,e) == e \in x.attached /\ Ready(x,e[2])
Wake(x,e,y) ==
  /\ CanWake(x,e)
  /\ y = [x EXCEPT !.attached = @ \ {e}, !.slots[e] = Select(x,e), !.deps[e[1]] = @-1]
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
MultiObligations ==
  /\ s.attached \cap s.batch = {}
  /\ s.attached \cup s.batch = {e \in Missing(s) : e[1] \in s.parsed}
  /\ \A i \in Rows : s.deps[i] = Cardinality((s.attached \cup s.batch) \cap Outgoing(i))

\* @ref LLP 0093#b16
StableMultiSlots ==
  \A e \in Edges : s.slots[e] # <<>> =>
    /\ e[1] \in s.parsed /\ e[2] \in s.parsed
    /\ s.slots[e] = Authored[e]

\* @ref LLP 0093#b16
NoStrandedMulti ==
  /\ \A i \in Rows \ s.retained :
       ~Runnable(s) => ENABLED (Receive(s,i,s') /\ Next /\ s'.retained = {i} \cup s.retained)
  /\ ~Runnable(s) /\ ~s.demand => ENABLED (Demand(s,s') /\ Next /\ s'.demand)
  /\ \A i \in Rows : CanParse(s,i) =>
       ENABLED (Parse(s,i,s') /\ Next /\ i \in s'.parsed)
  /\ s.parsed \subseteq s.retained
  /\ s.parsed # {} => s.demand
  /\ ~ENABLED (Next /\ (s'.demand # s.demand \/ s'.retained # s.retained)
       /\ ~(~Runnable(s) /\ (
             \/ (~s.demand /\ s' = [s EXCEPT !.demand = TRUE])
             \/ \E i \in Rows \ s.retained : s' = [s EXCEPT !.retained = {i} \cup s.retained])))
  /\ ~ENABLED (Next /\ (IF s' = s THEN probes' + 1 # probes \/ probes = 0
                        ELSE probes' # probes \/ ~Offer(s,s')))
  /\ \A e \in s.batch :
       ENABLED (Classify(s,e,s') /\ Next /\ e \notin s'.batch)
  /\ \A e \in Edges : CanWake(s,e) =>
       ENABLED (Wake(s,e,s') /\ Next /\ e \notin s'.attached)
  /\ Ready(s,Root) /\ ~Runnable(s) =>
       /\ ~s.noticed => ENABLED (Notice(s,s') /\ Next /\ s'.noticed)
       /\ ~s.final /\ s.retained = Rows => ENABLED (Observe(s,s') /\ Next /\ s'.final)
  /\ ~s.final \/ ~s.noticed => ENABLED (Next /\ s' # s)
  /\ (s.demand /\ s.retained = Rows /\ ~Runnable(s)) =>
       Ready(s,Root) /\ Missing(s) = {}

\* @ref LLP 0093#b16
MultiObservation ==
  /\ ~ENABLED (Next /\ ~s.noticed /\ s'.noticed /\
               (~Ready(s,Root) \/ Runnable(s) \/ s' # [s EXCEPT !.noticed = TRUE]))
  /\ ~ENABLED (Next /\ ~s.final /\ s'.final /\
               (~Ready(s,Root) \/ Runnable(s) \/ s.retained # Rows \/ s' # [s EXCEPT !.final = TRUE]))
  /\ (s.final \/ (s.noticed /\ SideOwner = 0)) => s.slots = Authored
=============================================================================
