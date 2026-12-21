---- MODULE FlightWireCaller ----
\* @ref LLP 0093
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server/src/ReactFlightServer.js
\* packages/react-client/src/ReactFlightClient.js
EXTENDS Naturals
CONSTANTS Width, Strings, Escapes, Budget, RootLabel, LeftLabel, RightLabel
VARIABLES response, unused
Input == [i \in 0..Width |-> <<RootLabel, LeftLabel, RightLabel>>[i+1]]
W == INSTANCE FlightWireContract WITH Branches <- Width, Atoms <- Strings,
     DollarAtoms <- Escapes, ExplorerBudget <- Budget, wire <- response, events <- unused
Init == response = W!Initial(Input) /\ unused = 0
Next == UNCHANGED unused /\ \E e \in W!Alphabet : W!Offer(response,e,response')
Spec == Init /\ [][Next]_<<response,unused>>

\* @ref LLP 0093#b4
Caller ==
  /\ unused = 0
  /\ \A e \in W!Alphabet :
       W!Enabled(response,e) => ENABLED (W!Offer(response,e,response') /\ Next)
  /\ IF W!Complete(response) /\ response.replayed
       THEN W!Ready(response) /\ W!Tree(response) = Input /\ response.first = Input
       ELSE ENABLED Next
====
