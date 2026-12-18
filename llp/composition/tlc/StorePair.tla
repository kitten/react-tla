---- MODULE StorePair ----
EXTENDS Naturals, Sequences
CONSTANT Readers
VARIABLES published, visible, requests, attached, phase, callbacks, painted, retired
P == INSTANCE ExternalStoresContract WITH Snapshots <- {1,2}
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0
Init == P!Init /\ R!Init
rv == <<visible,requests,attached,phase,callbacks,painted,retired>>
Accept == R!Publication([id |-> published.id, applied |-> {}, children |-> <<>>, context |-> 0,
                 contextReads |-> <<0,0>>, storeReads |-> published.values], <<>>)
Next == \/ /\ published.id < 2 /\ visible.id = published.id /\ phase = "settled"
           /\ \E n \in 1..Readers, v \in {1,2} :
                 P!Publish([id |-> published.id+1, values |-> [i \in 1..n |-> v]])
           /\ UNCHANGED rv
        \/ /\ visible.id < published.id /\ DOMAIN published.values = 1..2
           /\ Accept /\ UNCHANGED published
        \/ /\ R!Layout(<<>>,FALSE) /\ UNCHANGED published
Fits == visible.id = published.id \/ ENABLED Accept
Two == DOMAIN published.values # 1..2 \/ Fits
====
