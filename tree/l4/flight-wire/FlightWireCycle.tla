-------------------------- MODULE FlightWireCycle ---------------------------
EXTENDS Naturals
CONSTANTS Size, ProbeBudget
VARIABLES s, probes

\* Rows carry a concrete shell, with one outstanding slot pointing to
\* the next row's stable projection. Distinct row labels stand for
\* distinct allocation locations, not IDs chosen by receipt order.
Rows == 1..Size
Root == 1
Target(i) == IF i = Size THEN Root ELSE i+1

Initial == [retained |-> {}, parsed |-> {}, demand |-> FALSE,
            slots |-> [i \in Rows |-> <<>>], observed |-> FALSE]
Receive(x,i,y) ==
  /\ i \notin x.retained
  /\ y = [x EXCEPT !.retained = @ \cup {i}]
Demand(x,y) == /\ ~x.demand /\ y = [x EXCEPT !.demand = TRUE]
CanParse(x,i) ==
  /\ i \in x.retained \ x.parsed
  /\ (i = Root /\ x.demand) \/ (\E j \in x.parsed : Target(j) = i)
Parse(x,i,y) ==
  /\ CanParse(x,i)
  /\ y = [x EXCEPT !.parsed = @ \cup {i}]

Waiting(x,i) == x.slots[i] = <<>>
Ready(x,i) == i \in x.parsed /\ ~Waiting(x,i)
Cycle(x) == \A i \in Rows : i \in x.parsed /\ Waiting(x,i)
CanPatch(x,i) ==
  /\ i \in x.parsed /\ Waiting(x,i)
  /\ Ready(x,Target(i)) \/ Cycle(x)
Selection(x,i) == IF Target(i) \in x.parsed THEN <<Target(i)>> ELSE <<>>
Patch(x,i,y) ==
  /\ CanPatch(x,i)
  /\ y = [x EXCEPT !.slots[i] = Selection(x,i)]
Runnable(x) ==
  \E i \in Rows : CanParse(x,i) \/ CanPatch(x,i)
Observe(x,y) ==
  /\ Ready(x,Root) /\ ~Runnable(x) /\ ~x.observed
  /\ y = [x EXCEPT !.observed = TRUE]
Offer(x,y) ==
  \/ Demand(x,y)
  \/ Observe(x,y)
  \/ \E i \in Rows : Receive(x,i,y) \/ Parse(x,i,y) \/ Patch(x,i,y)

Init == /\ s = Initial /\ probes = ProbeBudget
Next ==
  \/ /\ Offer(s,s') /\ UNCHANGED probes
  \/ /\ probes > 0 /\ probes' = probes-1 /\ UNCHANGED s
Spec == Init /\ [][Next]_<<s,probes>>

\* @ref LLP 0093#b14
StableSlots ==
  \A i \in Rows : Ready(s,i) =>
    /\ Target(i) \in s.parsed
    /\ s.slots[i] = <<Target(i)>>

\* @ref LLP 0093#b14
CompletedRing ==
  /\ ~ENABLED (Next /\ ~s.observed /\ s'.observed /\
               (~Ready(s,Root) \/ Runnable(s) \/ s' # [s EXCEPT !.observed = TRUE]))
  /\ s.observed => s.slots = [i \in Rows |-> <<Target(i)>>]

\* @ref LLP 0093#b14
NoStrandedRing ==
  /\ \A i \in Rows \ s.retained :
       ENABLED (Receive(s,i,s') /\ Next /\ s'.retained = {i} \cup s.retained)
  /\ ~s.demand => ENABLED (Demand(s,s') /\ Next /\ s'.demand)
  /\ \A i \in Rows : CanParse(s,i) =>
       ENABLED (Parse(s,i,s') /\ Next /\ i \in s'.parsed)
  /\ s.parsed \subseteq s.retained
  /\ s.parsed # {} => s.demand
  /\ ~ENABLED (Next /\ (s'.demand # s.demand \/ s'.retained # s.retained)
       /\ ~(
             \/ (~s.demand /\ s' = [s EXCEPT !.demand = TRUE])
             \/ \E i \in Rows \ s.retained : s' = [s EXCEPT !.retained = {i} \cup s.retained]))
  /\ ~ENABLED (Next /\ (IF s' = s THEN probes' + 1 # probes \/ probes = 0
                        ELSE probes' # probes \/ ~Offer(s,s')))
  /\ \A i \in Rows : CanPatch(s,i) =>
       ENABLED (Patch(s,i,s') /\ Next /\ s'.slots[i] # s.slots[i])
  /\ Ready(s,Root) /\ ~s.observed /\ ~Runnable(s) =>
       ENABLED (Observe(s,s') /\ Next /\ s'.observed)
  /\ ~s.observed => ENABLED (Next /\ s' # s)
  /\ (~s.observed) =>
       s.retained # Rows \/ ~s.demand \/ Runnable(s) \/ Ready(s,Root)
=============================================================================
