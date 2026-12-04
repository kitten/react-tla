---- MODULE TraceDOMSingletons ----
EXTENDS DOMSingletonsContract, Sequences, DOMSingletonsObservation
VARIABLE pos
Begin == Init /\ pos = 0
Advance ==
  /\ pos < Len(Frames)
  /\ LET f == Frames[pos+1]
     IN /\ Offer(host,f.call,host')
        /\ host'.nodes = f.frame
        /\ host'.acquired = {k \in DOMAIN f.bound : f.bound[k]}
  /\ pos' = pos+1 /\ UNCHANGED calls
TraceSpec == Begin /\ [][Advance]_<<host,calls,pos>>

\* @ref LLP 0075#b5
NeverAccepted == ~(Len(Frames) > 0 /\ pos = Len(Frames) /\ host.phase = "idle"
                   /\ Frames[pos].call.op = "settle" /\ host.acquired = {} /\ Settled)
====
