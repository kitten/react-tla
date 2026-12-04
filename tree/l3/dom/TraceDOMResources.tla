---- MODULE TraceDOMResources ----
EXTENDS DOMResourcesContract, Sequences, DOMResourcesObservation
VARIABLE position

Advance ==
  /\ position < Len(Frames)
  /\ LET entry == Frames[position+1]
     IN /\ Offer(host,entry.call,host')
        /\ DOMAIN host'.resources = {entry.resources[i].key : i \in 1..Len(entry.resources)}
        /\ Cardinality(DOMAIN host'.resources) = Len(entry.resources)
        /\ \A i \in 1..Len(entry.resources) :
             host'.resources[entry.resources[i].key] = entry.resources[i].value
        /\ host'.attached = {entry.attached[i].key : i \in 1..Len(entry.attached)}
        /\ Cardinality(host'.attached) = Len(entry.attached)
        /\ \A i \in 1..Len(entry.attached) :
             host'.payloads[entry.attached[i].key] = entry.attached[i].value
  /\ position' = position+1 /\ UNCHANGED calls
Begin == Init /\ position = 0
TraceSpec == Begin /\ [][Advance]_<<host,calls,position>>

\* @ref LLP 0074#b5
NeverAccepted == ~(Len(Frames) > 0 /\ position = Len(Frames) /\ host.phase = "idle"
                   /\ ~host.pending /\ Settled)
====
