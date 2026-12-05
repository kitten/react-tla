---- MODULE TraceFlightWire ----
\* @ref LLP 0093
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server/src/ReactFlightServer.js
\* packages/react-client/src/ReactFlightClient.js
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
EXTENDS Naturals, Sequences
CONSTANTS Width, Tokens, Escapes, Budget, InputTokens, Words
VARIABLES wire, events, word, cursor
W == INSTANCE FlightWireContract WITH Branches <- Width, Atoms <- Tokens,
     DollarAtoms <- Escapes, ExplorerBudget <- Budget
Input == [i \in 0..Width |-> InputTokens[i+1]]
Result(kind, value) == [kind |-> kind, value |-> value, ref |-> 0]
View(root, label, branches, closed) ==
  [root |-> root, label |-> label, branches |-> branches, closed |-> closed]
Step(kind, slot, seen, view) ==
  [event |-> W!Event(kind,slot), seen |-> seen, view |-> view]
Init == /\ word \in Words /\ cursor = 0 /\ events = 0 /\ wire = W!Initial(Input)
Next == /\ cursor < Len(word) /\ cursor' = cursor+1 /\ UNCHANGED <<events,word>>
        /\ LET e == word[cursor+1].event IN
             IF e.kind = "fragment" THEN UNCHANGED wire ELSE W!Offer(wire,e,wire')
Spec == Init /\ [][Next]_<<wire,events,word,cursor>>

\* @ref LLP 0093#b5
Replay ==
  /\ IF cursor = 0 THEN TRUE
     ELSE IF word[cursor].seen THEN W!View(wire) = word[cursor].view ELSE TRUE
  /\ IF cursor = Len(word) THEN W!Complete(wire) /\ W!Tree(wire) = Input
     ELSE ENABLED Next
====
