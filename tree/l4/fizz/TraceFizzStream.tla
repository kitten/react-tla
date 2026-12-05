---- MODULE TraceFizzStream ----
EXTENDS FizzStreamContract, FizzStreamObservation
VARIABLE pos
Begin ==
  /\ stream = Initial(Kind, Regions, InitiallyAvailable, InitiallyOpenable)
  /\ actions = 0 /\ pos = 0
Advance ==
  /\ pos < Len(Word) /\ Offer(stream,Word[pos+1],stream')
  /\ pos' = pos+1 /\ UNCHANGED actions
TraceSpec == Begin /\ [][Advance]_<<stream,actions,pos>>

\* @ref LLP 0077#b7
NeverAccepted == ~(pos = Len(Word) /\ Terminal(stream))
====
