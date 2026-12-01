---- MODULE UpdateQueueContract ----
EXTENDS Naturals, Sequences
CONSTANT InitialValue, Apply(_, _)
VARIABLES requests, acknowledged, value

Ids(items) == {items[i].id : i \in DOMAIN items}
Through(items, boundary) == SelectSeq(items, LAMBDA item: item.id < boundary)
Choose(items, chosen) == SelectSeq(items, LAMBDA item: item.id \in chosen)
Ordered(items) ==
  \A i, j \in DOMAIN items : i < j => items[i].id < items[j].id

RECURSIVE Result(_)
Result(items) ==
  IF Len(items) = 0 THEN InitialValue
  ELSE Apply(Result(SubSeq(items, 1, Len(items) - 1)), items[Len(items)])

Init == /\ requests = <<>>
        /\ acknowledged = {}
        /\ value = InitialValue

Submit(request) ==
  /\ Ordered(Append(requests, request))
  /\ requests' = Append(requests, request)
  /\ UNCHANGED <<acknowledged, value>>

\* @ref LLP 0010#b3 @source COMMENTED
Publish(chosen, boundary, adjustments) ==
  LET available == Through(requests, boundary)
      later == SelectSeq(requests, LAMBDA item: item.id >= boundary)
      result == Choose(available, chosen) \o adjustments
  IN /\ acknowledged \subseteq chosen
     /\ chosen \subseteq Ids(available)
     /\ \A i \in DOMAIN adjustments : adjustments[i].id >= boundary
     /\ Ordered(available \o adjustments \o later)
     /\ value' = Result(result)
     /\ IF chosen = Ids(available)
           THEN /\ requests' = available \o adjustments \o later
                /\ acknowledged' = chosen \cup Ids(adjustments)
           ELSE /\ requests' = requests
                /\ acknowledged' = chosen

Behavior(step) == Init /\ [][step]_<<requests, acknowledged, value>>
====
