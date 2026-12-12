------------------------ MODULE FlightWireWriterCut ------------------------
EXTENDS Naturals
CONSTANT ProbeBudget
VARIABLES s, probes

AnchorFirst == 1
EntriesFirst == 2
Orders == {AnchorFirst, EntriesFirst}
Unset == 0
MapValue == 1
NullValue == 2

(* Contracts root demand and both deliveries into a choice of the first
   row, a cut at the second row, and the resulting synchronous wake.
   map and alias encode two destinations, not two names for a debt. *)
Initial == [order |-> 0, phase |-> 0, map |-> Unset, alias |-> Unset]
First(x,o,y) == y = [x EXCEPT !.order = o, !.phase = 1]
Cut(x,y) ==
  y = IF x.order = AnchorFirst
      THEN [x EXCEPT !.phase = 2, !.map = MapValue]
      ELSE [x EXCEPT !.phase = 2, !.alias = NullValue]
Wake(x,y) ==
  y = IF x.order = AnchorFirst
      THEN [x EXCEPT !.phase = 3, !.alias = x.map]
      ELSE [x EXCEPT !.phase = 3, !.map = MapValue]
Offer(x,y) ==
  CASE x.phase = 0 -> \E o \in Orders : First(x,o,y)
    [] x.phase = 1 -> Cut(x,y)
    [] x.phase = 2 -> Wake(x,y)
    [] OTHER -> FALSE

Init == /\ s = Initial /\ probes = ProbeBudget
Next ==
  \/ /\ Offer(s,s') /\ UNCHANGED probes
  \/ /\ probes > 0 /\ probes' = probes-1 /\ UNCHANGED s
Spec == Init /\ [][Next]_<<s,probes>>

\* @ref LLP 0093#b17
CutFootprint ==
  s.phase = 2 =>
    IF s.order = AnchorFirst
    THEN s.map = MapValue /\ s.alias = Unset
    ELSE s.map = Unset /\ s.alias = NullValue

\* @ref LLP 0093#b17
CompletedCut ==
  s.phase = 3 =>
    s.map = MapValue /\
      s.alias = (IF s.order = AnchorFirst THEN MapValue ELSE NullValue)
=============================================================================
