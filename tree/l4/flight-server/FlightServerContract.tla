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

\* Classify each candidate directly from outstanding slots and delivered rows.
Permitted(s, e) ==
  LET i == e.slot
      fresh == i \notin s.used
      written == \E j \in 1..Len(s.output) : s.output[j].slot = i
  IN CASE e.kind = "reserve" -> fresh /\ s.phase = "open" /\ e.value = ""
       [] e.kind = "emit" -> ~fresh /\ ~written /\ s.phase # "closed"
                             /\ s.outcome[i] # "pending" /\ e.value = s.values[i]
       [] e.kind = "abort" -> s.phase = "open"
       [] e.kind = "end" -> s.phase # "closed" /\ Cardinality(s.used) = Len(s.output)
       [] OTHER -> ~fresh /\ s.phase = "open" /\ s.outcome[i] = "pending" /\ e.value \in Values

DeliveryEffect(s, e, t) ==
  LET prepare == e.kind \in {"value", "error"}
      cancel(i) == e.kind = "abort" /\ i \in s.used /\ s.outcome[i] = "pending"
  IN /\ t.phase = CASE e.kind = "abort" -> "aborted"
                    [] e.kind = "end" -> "closed"
                    [] OTHER -> s.phase
     /\ t.used = (IF e.kind = "reserve" THEN {e.slot} \cup s.used ELSE s.used)
     /\ \A i \in Slots :
          /\ t.values[i] = IF prepare /\ i = e.slot THEN e.value ELSE s.values[i]
          /\ t.outcome[i] = CASE cancel(i) -> "cancelled"
                              [] prepare /\ i = e.slot -> e.kind
                              [] OTHER -> s.outcome[i]
     /\ t.output = IF e.kind = "emit"
                   THEN s.output \o <<[slot |-> e.slot, kind |-> s.outcome[e.slot], value |-> e.value]>>
                   ELSE s.output

Candidates ==
  {[kind |-> k, slot |-> 0, value |-> ""] : k \in {"abort", "end"}}
  \cup {[kind |-> k, slot |-> i, value |-> v] :
         k \in {"reserve", "emit", "error", "value"}, i \in Slots, v \in {""} \cup Values}

\* @ref LLP 0091#b3
Delivery ==
  /\ Alphabet = Candidates
  /\ \A e \in Candidates :
       /\ (ENABLED Offer(response, e, response')) = Permitted(response, e)
       /\ Permitted(response, e) /\ events < MaxEvents =>
            ENABLED (Offer(response, e, response') /\ Next /\ events' = 1 + events)
  /\ Len(response.output) = Cardinality(Sent(response))
  /\ \A j \in 1..Len(response.output) :
       LET e == response.output[j] IN
       /\ e.slot \in response.used
       /\ e.kind \in Outcomes /\ e.kind = response.outcome[e.slot]
       /\ e.value = response.values[e.slot]
  /\ response.phase = "closed" => Sent(response) = response.used

\* @ref LLP 0091#b1
RootedReservation ==
  /\ response.phase = "open" /\ response.used = {0} /\ events = 0
  /\ response.output = <<>>
  /\ \A i \in Slots : response.outcome[i] = "pending" /\ response.values[i] = ""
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
     /\ \A j \in 1..Len(response.output) : response'.output[j] = response.output[j]
     /\ events < MaxEvents /\ events' = 1 + events
     /\ \E e \in Candidates : Permitted(response, e) /\ DeliveryEffect(response, e, response')
     /\ \A e \in Candidates :
          Offer(response, e, response') => DeliveryEffect(response, e, response')]_<<response, events>>
====
