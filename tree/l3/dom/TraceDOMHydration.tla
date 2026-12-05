---- MODULE TraceDOMHydration ----
EXTENDS DOMHydration, DOMHydrationObservation
VARIABLES host, pos

Init == host = Initial(Tree) /\ pos = 0
Advance == pos < Len(Calls) /\ Step(Tree,host,Calls[pos+1],host') /\ pos' = pos+1
Spec == Init /\ [][Advance]_<<host,pos>>

\* @ref LLP 0076#b6 @invariant INV-HOST
NeverAccepted == ~(Len(Calls) > 0 /\ pos = Len(Calls) /\ Calls[pos].op = "snapshot")
====
