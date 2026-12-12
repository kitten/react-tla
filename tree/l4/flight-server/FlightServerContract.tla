---- MODULE FlightServerContract ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANTS MaxSlots, MaxEvents, Values
ASSUME MaxSlots \in Nat /\ MaxSlots > 0 /\ MaxEvents \in Nat /\ Values # {}
VARIABLES response, events

Slots == 0..(MaxSlots-1)
Outcomes == {"value", "error", "cancelled"}
Event(kind, slot, value) == [kind |-> kind, slot |-> slot, value |-> value]
Signal(kind) == Event(kind, 0, "")
Initial == [phase |-> "open", used |-> {0}, outcome |-> [i \in Slots |-> "pending"],
            values |-> [i \in Slots |-> ""], output |-> <<>>]
Pending(s) == {i \in s.used : s.outcome[i] = "pending"}
Sent(s) == {s.output[j].slot : j \in 1..Len(s.output)}

Offer(s, e, t) ==
  CASE e.kind = "reserve" ->
         /\ s.phase = "open" /\ e.slot \in Slots \ s.used /\ e.value = ""
         /\ t = [s EXCEPT !.used = @ \cup {e.slot}]
    [] e.kind \in {"value", "error"} ->
         /\ s.phase = "open" /\ e.slot \in Pending(s) /\ e.value \in Values
         /\ t = [s EXCEPT !.outcome[e.slot] = e.kind, !.values[e.slot] = e.value]
    [] e = Signal("abort") ->
         /\ s.phase = "open"
         /\ t = [s EXCEPT !.phase = "aborted",
                   !.outcome = [i \in Slots |-> IF i \in Pending(s) THEN "cancelled" ELSE @[i]]]
    [] e.kind = "emit" ->
         /\ s.phase # "closed" /\ e.slot \in s.used \ (Pending(s) \cup Sent(s))
         /\ e.value = s.values[e.slot]
         /\ t = [s EXCEPT !.output = Append(@, Event(s.outcome[e.slot], e.slot, e.value))]
    [] e = Signal("end") ->
         /\ s.phase # "closed" /\ Sent(s) = s.used
         /\ t = [s EXCEPT !.phase = "closed"]
    [] OTHER -> FALSE

Alphabet == {Signal("abort"), Signal("end")} \cup
  {Event(k,i,v) : k \in {"value","error","emit","reserve"}, i \in Slots, v \in Values \cup {""}}
Init == response = Initial /\ events = 0
Next == /\ events < MaxEvents /\ events' = events + 1
        /\ \E e \in Alphabet : Offer(response, e, response')
Spec == Init /\ [][Next]_<<response, events>>

\* @ref LLP 0091#b3
Delivery ==
  /\ Len(response.output) = Cardinality(Sent(response))
  /\ \A j \in 1..Len(response.output) :
       LET e == response.output[j] IN
       /\ e.slot \in response.used
       /\ e.kind \in Outcomes /\ e.kind = response.outcome[e.slot]
       /\ e.value = response.values[e.slot]
  /\ response.phase = "closed" => Sent(response) = response.used

\* @ref LLP 0091#b1
RootedReservation ==
  /\ response.phase = "open" /\ response.used = {0}
  /\ [][response'.used # response.used =>
          /\ response.phase = "open" /\ response'.phase = "open"
          /\ response.used \subseteq response'.used
          /\ \E i \in Slots \ response.used : response'.used = response.used \cup {i}]_response

\* @ref LLP 0091#b2
AbortPreservesPrepared ==
  [][(response.phase = "open" /\ response'.phase = "aborted") =>
       /\ response'.used = response.used
       /\ \A i \in response.used :
            IF i \in Pending(response)
            THEN response'.outcome[i] = "cancelled" /\ response'.values[i] = response.values[i]
            ELSE /\ response'.outcome[i] = response.outcome[i]
                 /\ response'.values[i] = response.values[i]]_response

\* @ref LLP 0091#b3
OutputAppendOnly ==
  [][/\ Len(response'.output) >= Len(response.output)
     /\ \A j \in 1..Len(response.output) : response'.output[j] = response.output[j]]_response
====
