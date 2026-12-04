---- MODULE TraceDOMHost ----
EXTENDS DOMHostContract, DOMHostObservation
VARIABLE index

Begin == index = 0 /\ host = Start /\ calls = 0
Advance ==
  /\ index < Len(Steps)
  /\ LET e == Steps[index+1] IN
       /\ Offer(host,e.call,host')
       /\ host'.roots = e.roots
       /\ Unique(e.ids)
       /\ Items(e.ids) = Known(host')
       /\ [i \in 1..Len(e.ids) |-> host'.nodes[e.ids[i]]] = e.nodes
  /\ index' = index+1 /\ UNCHANGED calls

\* @ref LLP 0073#b5
NeverAccepted == ~(Len(Steps) > 0 /\ index = Len(Steps) /\ ~host.open /\
                   \E i \in 1..index: Steps[i].call.op = "reset")
====
