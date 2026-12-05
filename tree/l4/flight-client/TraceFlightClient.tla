---- MODULE TraceFlightClient ----
EXTENDS FlightClient, Sequences
CONSTANTS Words, Grey
VARIABLES fixture, cursor

Step(kind, e, results) == [kind |-> kind, event |-> e, results |-> results]

TraceInit == /\ WorkInit /\ fixture \in 1..Len(Words) /\ cursor = 0
Word == Words[fixture]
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
     IF Grey THEN WorkStep(s)
     ELSE /\ Offer(client,s.event,client')
          /\ UNCHANGED <<events, stages, buffered, pieces>>
  /\ cursor' = cursor + 1 /\ UNCHANGED fixture
TraceSpec == TraceInit /\ [][TraceNext]_<<client,events,stages,buffered,pieces,fixture,cursor>>

\* @ref LLP 0092#b5
Replay ==
  /\ cursor > 0 => \A i \in Slots : client.results[i] = Word[cursor].results[i+1]
  /\ IF cursor < Len(Word) THEN ENABLED TraceNext ELSE client.closed
====
