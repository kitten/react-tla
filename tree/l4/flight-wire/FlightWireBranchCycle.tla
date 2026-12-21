----------------------- MODULE FlightWireBranchCycle ------------------------
EXTENDS Naturals
CONSTANTS Size, Sides, ProbeBudget
VARIABLES s, probes

Ring == 1..Size
Root == 1
SideRows == (Size+1)..(Size+Sides)
Rows == Ring \cup SideRows
Successor(i) == IF i = Size THEN Root ELSE i+1
Targets(i) ==
  IF i = Root THEN {Successor(i)} \cup SideRows
  ELSE IF i \in Ring THEN {Successor(i)} ELSE {}
Edges == {<<i,j>> \in Rows \X Rows : j \in Targets(i)}
Internal == {<<i,Successor(i)>> : i \in Ring}
Authored == [e \in Edges |-> e[2]]

Initial == [retained |-> {}, parsed |-> {}, demand |-> FALSE,
            slots |-> [e \in Edges |-> 0], observed |-> FALSE]
Missing(x) == {e \in Edges : x.slots[e] = 0}
Ready(x,i) == i \in x.parsed /\ ~\E e \in Missing(x) : e[1] = i
CanParse(x,i) ==
  /\ i \in x.retained \ x.parsed
  /\ (i = Root /\ x.demand) \/ (\E j \in x.parsed : i \in Targets(j))
Parse(x,i,y) ==
  /\ CanParse(x,i)
  /\ y = [x EXCEPT !.parsed = @ \cup {i}]

Cycle(x) == Ring \subseteq x.parsed /\ Internal \subseteq Missing(x)
CanPatch(x,e) ==
  /\ e \in Missing(x) /\ e[1] \in x.parsed
  /\ Ready(x,e[2]) \/ (e \in Internal /\ Cycle(x))
Patch(x,e,y) ==
  /\ CanPatch(x,e)
  /\ y = [x EXCEPT !.slots[e] = e[2]]
Runnable(x) ==
  (\E i \in Rows : CanParse(x,i)) \/ (\E e \in Edges : CanPatch(x,e))

Receive(x,i,y) ==
  /\ ~Runnable(x) /\ i \notin x.retained
  /\ y = [x EXCEPT !.retained = @ \cup {i}]
Demand(x,y) ==
  /\ ~Runnable(x) /\ ~x.demand
  /\ y = [x EXCEPT !.demand = TRUE]
Observe(x,y) ==
  /\ Ready(x,Root) /\ ~Runnable(x) /\ ~x.observed
  /\ y = [x EXCEPT !.observed = TRUE]
Offer(x,y) ==
  \/ Demand(x,y)
  \/ Observe(x,y)
  \/ \E i \in Rows : Receive(x,i,y) \/ Parse(x,i,y)
  \/ \E e \in Edges : Patch(x,e,y)

Init == /\ s = Initial /\ probes = ProbeBudget
Next ==
  \/ /\ Offer(s,s') /\ UNCHANGED probes
  \/ /\ probes > 0 /\ probes' = probes-1 /\ UNCHANGED s
Spec == Init /\ [][Next]_<<s,probes>>

\* @ref LLP 0093#b15
StableBranchSlots ==
  \A e \in Edges : s.slots[e] # 0 =>
    /\ e[1] \in s.parsed /\ e[2] \in s.parsed
    /\ s.slots[e] = Authored[e]
    /\ e \in Internal \/ Ready(s,e[2])

\* @ref LLP 0093#b15
PartialDrain ==
  (s.demand /\ Ring \subseteq s.retained /\ ~(SideRows \subseteq s.retained)
    /\ ~Runnable(s)) =>
      /\ Ring \subseteq s.parsed
      /\ ~(Internal \subseteq Missing(s))
      /\ ~Ready(s,Root) /\ ~s.observed

\* @ref LLP 0093#b15
CompletedBranch ==
  /\ ~ENABLED (Next /\ ~s.observed /\ s'.observed /\
               (~Ready(s,Root) \/ Runnable(s) \/ s' # [s EXCEPT !.observed = TRUE]))
  /\ s.observed => s.slots = Authored

\* @ref LLP 0093#b15
NoStrandedBranch ==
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
  /\ \A i \in Edges : CanPatch(s,i) =>
       ENABLED (Patch(s,i,s') /\ Next /\ s'.slots[i] # s.slots[i])
  /\ Ready(s,Root) /\ ~s.observed /\ ~Runnable(s) =>
       ENABLED (Observe(s,s') /\ Next /\ s'.observed)
  /\ ~s.observed => ENABLED (Next /\ s' # s)
  /\ (s.demand /\ s.retained = Rows /\ ~Runnable(s)) =>
       Ready(s,Root) /\ s.slots = Authored
=============================================================================
