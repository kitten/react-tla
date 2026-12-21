---- MODULE FlightClientCaller ----
\* @ref LLP 0092
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
\* packages/react-client/src/ReactFlightClient.js
EXTENDS Naturals
CONSTANTS SlotCount, Payloads, EscapedPayloads, ExplorerBudget
VARIABLES response, budget, supplied, closed
Flight == INSTANCE FlightClientContract WITH
  MaxSlots <- SlotCount, Values <- Payloads, Escaped <- EscapedPayloads,
  MaxEvents <- ExplorerBudget, client <- response, events <- budget
Root == Flight!Row("reference",0,"",1)
Child == Flight!Row("model",1,"child",0)
Begin == response = Flight!Initial /\ budget = 0 /\ supplied = {} /\ closed = FALSE
Feed(r) ==
  /\ r \notin supplied /\ Flight!Offer(response, Flight!Deliver(r), response')
  /\ supplied' = supplied \cup {r} /\ UNCHANGED closed
Demand(i) ==
  /\ Flight!Offer(response, Flight!Read(i), response')
  /\ UNCHANGED <<supplied, closed>>
Finish ==
  /\ supplied = {Root, Child} /\ ~closed
  /\ Flight!Offer(response, Flight!End, response')
  /\ closed' = TRUE /\ UNCHANGED supplied
Advance == UNCHANGED budget /\
  (Feed(Root) \/ Feed(Child) \/ Demand(0) \/ Demand(1) \/ Finish)
CallerSpec == Begin /\ [][Advance]_<<response,budget,supplied,closed>>

\* @ref LLP 0092#b4
CallerProgress ==
  /\ \A r \in {Root, Child} \ supplied : ENABLED (Feed(r) /\ Advance /\ response'.rows[r.slot] = r /\ r \in supplied')
  /\ \A i \in {0, 1} \ response.reads :
       (i = 0 \/ (0 \in response.reads /\ Root \in supplied)) => ENABLED (Demand(i) /\ Advance /\ i \in response'.reads)
  /\ (supplied = {Root, Child} /\ ~closed => ENABLED (Finish /\ Advance /\ closed' /\ response'.closed))
  /\ IF closed /\ response.reads = {0,1}
     THEN /\ response.results[0] = Flight!Decoded(Root)
          /\ response.results[1] = Flight!Decoded(Child)
     ELSE ENABLED Advance
====
