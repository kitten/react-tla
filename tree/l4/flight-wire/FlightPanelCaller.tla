---- MODULE FlightPanelCaller ----
\* @ref LLP 0093#b4
EXTENDS Naturals
CONSTANTS Width, Label, Left, Right
VARIABLES response, first, replay, count
T == INSTANCE FlightTransportContract WITH Branches <- Width
Input == [i \in 0..Width |-> <<Label, Left, Right>>[i+1]]
Init == /\ response = T!Initial(Input)
        /\ first = [i \in 0..Width |-> ""]
        /\ replay = FALSE /\ count = 0
Next == \E e \in T!Alphabet :
          /\ T!Offer(response,e,response')
          /\ first' = IF e = T!Again THEN T!Tree(response) ELSE first
          /\ replay' = (replay \/ e = T!Again)
          /\ count' = count + 1
Spec == Init /\ [][Next]_<<response,first,replay,count>>

\* @ref LLP 0093#b4
Panel ==
  /\ \A e \in T!Alphabet :
       (ENABLED T!Offer(response,e,response')) =>
         ENABLED (T!Offer(response,e,response') /\ Next /\ count' = count + 1)
  /\ \A i \in 1..Width :
       LET branch == T!View(response).branches[i] IN
       branch.kind = "fulfilled" =>
         /\ T!View(response).root = "fulfilled"
         /\ branch.value = Input[i]
  /\ (replay => first = Input)
  /\ (T!Complete(response) => T!Ready(response) /\ T!Tree(response) = Input)
  /\ IF replay /\ T!Complete(response) THEN count = 6*Width + 8
     ELSE count < 6*Width + 8 /\ ENABLED Next
====
