---- MODULE TraceFlightServer ----
EXTENDS FlightServer
CONSTANTS Words, Grey
VARIABLES fixture, cursor
TraceInit == /\ WorkInit /\ fixture \in 1..Len(Words) /\ cursor = 0
Word == Words[fixture]
InternalKinds == {"attempt", "suspend", "ping"}
WorkAction(e) ==
  CASE e.kind = "reserve" -> Reserve(0, e.slot)
    [] e.kind = "attempt" -> Attempt(e.slot)
    [] e.kind = "suspend" -> Suspend(e.slot)
    [] e.kind = "ping" -> Ping(e.slot)
    [] e.kind \in {"value", "error"} -> Finish(e.slot, e.kind, e.value)
    [] e.kind = "abort" -> Abort
    [] e.kind = "emit" -> Publish(e.slot) /\ response.values[e.slot] = e.value
    [] e.kind = "end" -> Close
    [] OTHER -> FALSE
WorkStep(e) ==
  IF e.kind \in InternalKinds
  THEN /\ e.slot \in Slots /\ e = Event(e.kind, e.slot, "")
       /\ WorkAction(e)
  ELSE /\ e \in Alphabet
       /\ WorkAction(e)
       /\ Offer(response, e, response')
TraceNext ==
  /\ cursor < Len(Word)
  /\ LET e == Word[cursor+1] IN
        IF Grey THEN WorkStep(e)
        ELSE Offer(response, e, response') /\ UNCHANGED <<events, tasks, attempts>>
  /\ cursor' = cursor + 1 /\ UNCHANGED fixture
TraceSpec == TraceInit /\ [][TraceNext]_<<response, events, tasks, attempts, fixture, cursor>>

\* @ref LLP 0091#b5
Replay ==
  IF cursor < Len(Word) THEN ENABLED TraceNext ELSE response.phase = "closed"
====
