---- MODULE UpdateQueueContract ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1304, 1566, 1631, 3724.
EXTENDS Naturals, Sequences
CONSTANT InitialValue, Apply(_, _)
VARIABLES requests, acknowledged, value

Ids(items) == {items[i].id : i \in DOMAIN items}
Through(items, boundary) == SelectSeq(items, LAMBDA item: item.id < boundary)
Choose(items, chosen) == SelectSeq(items, LAMBDA item: item.id \in chosen)
Ordered(items) ==
  \A i, j \in DOMAIN items : i < j => items[i].id < items[j].id

RECURSIVE Effects(_), Result(_)
Effects(items) ==
  IF Len(items) = 0 THEN <<>>
  ELSE LET earlier == Effects(SubSeq(items, 1, Len(items) - 1))
           item == items[Len(items)]
           unseen == SelectSeq(item.adjustments, LAMBDA call: call.id \notin Ids(earlier))
       IN earlier \o unseen \o <<item.call>>

Result(calls) ==
  IF Len(calls) = 0 THEN InitialValue
  ELSE Apply(Result(SubSeq(calls, 1, Len(calls) - 1)), calls[Len(calls)])

Entry(call, adjustments) == [id |-> call.id, call |-> call, adjustments |-> adjustments]
Entries(calls) == [i \in DOMAIN calls |-> Entry(calls[i], <<>>)]

Init == /\ requests = <<>>
        /\ acknowledged = {}
        /\ value = InitialValue

Submit(request, prepared) ==
  /\ Ordered(Append(requests, request))
  /\ \E adjustments \in prepared \cup {<<>>} :
      /\ Ordered(Append(adjustments, request))
      /\ requests' = Append(requests, Entry(request, adjustments))
  /\ UNCHANGED <<acknowledged, value>>

\* @ref LLP 0010#b3 @source COMMENTED
Publish(chosen, boundary, adjustments) ==
  LET available == Through(requests, boundary)
      later == SelectSeq(requests, LAMBDA item: item.id >= boundary)
      result == Effects(Choose(available, chosen)) \o adjustments
  IN /\ acknowledged \subseteq chosen
     /\ chosen \subseteq Ids(available)
     /\ \A i \in DOMAIN adjustments : adjustments[i].id >= boundary
     /\ Ordered(available \o Entries(adjustments) \o later)
     /\ value' = Result(result)
     /\ IF chosen = Ids(available)
           THEN /\ requests' = available \o Entries(adjustments) \o later
                /\ acknowledged' = chosen \cup Ids(adjustments)
           ELSE /\ requests' = requests
                /\ acknowledged' = chosen

Behavior(step) == Init /\ [][step]_<<requests, acknowledged, value>>
====
