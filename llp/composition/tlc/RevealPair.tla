---- MODULE RevealPair ----
EXTENDS Naturals
CONSTANTS Bound, Guard
VARIABLES visible, ok
T == INSTANCE SuspenseTransitionsContract
S == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- 0
Cut(x) == [view |-> x.view, identity |-> x.identity]
Init == T!Init /\ ok = TRUE
Next == \E id \in 1..Bound, ready \in BOOLEAN :
          LET after == T!Frame("content", id, 1, FALSE, 1, 10, 10, FALSE)
          IN /\ (Guard => ready)
             /\ T!Publish(after,"transition",TRUE)
             /\ ok' = S!ShowContent(Cut(visible), Cut(after), ready, id)
Fits == ok
====
