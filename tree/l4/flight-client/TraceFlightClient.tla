---- MODULE TraceFlightClient ----
\* @ref LLP 0092
\* React pin f732f2ad70f3334c7631b4cf7da413b0471521ea
\* packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js
\* packages/react-client/src/ReactFlightClient.js
EXTENDS FlightClient, Sequences
CONSTANTS Words, Grey
VARIABLES fixture, cursor

Step(kind, e, results, observedStages) ==
  [kind |-> kind, event |-> e, results |-> results, stages |-> observedStages]
Fixture(initialStages, steps) == [initialStages |-> initialStages, steps |-> steps]

TraceInit == /\ WorkInit /\ fixture \in 1..Len(Words) /\ cursor = 0
Word == Words[fixture].steps
Fragment == Event("fragment", Empty, 0)
MatchesEvent(s) ==
  CASE s.kind \in {"prefix", "last", "string", "row"} -> s.event \in {Deliver(r) : r \in Rows}
    [] s.kind = "continue" -> s.event = Fragment
    [] s.kind = "read" -> s.event \in {Read(i) : i \in Slots}
    [] s.kind = "end" -> s.event = End
    [] OTHER -> FALSE
WorkStep(s) ==
  CASE s.kind = "prefix" -> Prefix(s.event.row)
    [] s.kind = "continue" -> Continue
    [] s.kind = "last" -> /\ buffered = s.event.row /\ BinaryLast
    [] s.kind = "string" -> StringRow(s.event.row)
    [] s.kind = "read" -> Observe(s.event.slot)
    [] s.kind = "end" -> Close
    [] OTHER -> FALSE
TraceNext ==
  /\ cursor < Len(Word)
  /\ LET s == Word[cursor+1] IN
     /\ MatchesEvent(s)
     /\ IF Grey THEN WorkStep(s)
        ELSE /\ s.kind \in {"row", "read", "end"} /\ Offer(client,s.event,client')
             /\ UNCHANGED <<events, stages, buffered, pieces, bufferRows>>
  /\ cursor' = cursor + 1 /\ UNCHANGED fixture
TraceSpec == TraceInit /\ [][TraceNext]_<<client,events,stages,buffered,pieces,bufferRows,fixture,cursor>>

\* @ref LLP 0092#b5
Replay ==
  /\ cursor > 0 => \A i \in Slots : client.results[i] = Word[cursor].results[i+1]
  /\ Grey => LET observed == IF cursor = 0 THEN Words[fixture].initialStages ELSE Word[cursor].stages
             IN \A i \in Slots : stages[i] = observed[i+1]
  /\ IF cursor < Len(Word) THEN ENABLED TraceNext ELSE client.closed
====
