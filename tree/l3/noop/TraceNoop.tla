---- MODULE TraceNoop ----
EXTENDS NoopContract, NoopObservation
VARIABLE index

Flatten(s) == [i \in 1..Len(Walk(s.nodes,s.roots,{})) |->
  LET x == Walk(s.nodes,s.roots,{})[i] IN <<x,s.nodes[x].value,s.nodes[x].children>>]

Begin == index = 0 /\ host = Start /\ mode = ObservedMode /\ calls = 0
Advance ==
  /\ index < Len(Steps)
  /\ LET e == Steps[index+1] IN
       /\ Offer(ObservedMode,host,e.call,host')
       /\ Flatten(host') = e.frame
  /\ index' = index+1 /\ UNCHANGED <<mode,calls>>

\* @ref LLP 0071#b5
NeverAccepted == ~(Len(Steps) > 0 /\ index = Len(Steps) /\ ~host.open)
====
