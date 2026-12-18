---- MODULE RootRuntimeTrace ----
EXTENDS RootComposition

CONSTANTS Observations, Inspect
VARIABLE observed

Frame(frame) ==
  <<frame.context, IF Len(frame.children) > 0 THEN frame.children[1][1][1] ELSE "">>
Keys(frame, names) ==
  LET children == SelectSeq(frame.children, LAMBDA child: child[2] \in names)
  IN [i \in DOMAIN children |-> children[i][1][1]]

Owner(id) == IF Inspect THEN <<id>> ELSE <<>>
Has(log, kind) == \E i \in DOMAIN log : log[i].kind = kind
On(flag, row) == IF flag THEN <<row>> ELSE <<>>

RuntimeNext ==
  CASE Len(requests') > Len(requests) ->
       LET request == Word[Len(requests')]
       IN <<<<"submit", request.context, request.children[1][1]>>>>
    [] attempt' > attempt -> On(Inspect, <<"start", attempt'>>)
    [] commits' > commits ->
       <<<<"claim", Frame(visible), Keys(visible, attached), Frame(Ticket'.values[1])>> \o Owner(active'.id)>>
    [] visible' # visible ->
       On(Has(callbacks', "layout-clean"), <<"layout-clean", visible.context>>)
       \o <<<<"publish", Frame(visible'), Keys(visible', attached')>>>>
    [] layouts' > layouts ->
       <<<<"layout", Frame(visible), Keys(visible, attached')>> \o Owner(layoutOwner')>>
    [] owed > 0 /\ owed' = 0 ->
       On(Has(NewCallbacks, "passive-clean"), <<"passive-clean", previous[1]>>)
       \o <<<<"passive", Frame(visible)>> \o Owner(active.id)>>
    [] OTHER -> <<>>

TraceInit == Init /\ observed = 0
TraceNext ==
  /\ Next
  /\ LET rows == RuntimeNext
         last == observed + Len(rows)
     IN /\ last <= Len(Observations)
        /\ rows = SubSeq(Observations, observed + 1, last)
        /\ observed' = last

WitnessAbsent ==
  ~(observed = Len(Observations) /\ visible.id = 2 /\ painted = visible.id /\ Window = "idle")

PrefixAbsent == observed # Len(Observations)
====
