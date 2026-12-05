---- MODULE TraceFizzHydration ----
EXTENDS FizzHydrationContract, FizzHydrationObservation
VARIABLE pos
Begin ==
  /\ pairing = Initial(Kind,Regions,Available,TRUE,Different)
  /\ pos = 0 /\ actions = 0
Advance ==
  /\ pos < Len(Word) /\ Offer(pairing,Word[pos+1],pairing')
  /\ pos' = pos+1 /\ UNCHANGED actions
TraceSpec == Begin /\ [][Advance]_<<pairing,actions,pos>>

\* @ref LLP 0080#b7
NeverAccepted ==
  ~(pos = Len(Word) /\ Server!Terminal(pairing.server)
    /\ pairing.received = pairing.server.chunks /\ pairing.settled.ready = Regions
    /\ pairing.client.delivered = Delivered)
====
