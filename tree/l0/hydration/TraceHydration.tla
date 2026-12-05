---- MODULE TraceHydration ----
EXTENDS HydrationContract, HydrationObservation
VARIABLE pos
Begin == view = Initial(DOMAIN InitialFrame) /\ steps = 0 /\ pos = 0
Advance ==
  /\ pos < Len(Word)
  /\ LET entry == Word[pos+1] IN
     /\ Offer(view,entry.request,view')
     /\ view'.published.visible = entry.frame
     /\ view'.published.ready = {entry.ready[i] : i \in 1..Len(entry.ready)}
     /\ view'.delivered = entry.delivered
  /\ pos' = pos+1 /\ UNCHANGED steps
TraceSpec == Begin /\ [][Advance]_<<view,steps,pos>>

\* @ref LLP 0076#b7 @invariant INV-ATOMIC
NeverAccepted == ~(Len(Word) > 0 /\ pos = Len(Word) /\ view.working = "" /\ SettledView /\ Interactive)
====
