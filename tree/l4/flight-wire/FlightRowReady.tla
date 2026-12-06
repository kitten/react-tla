---- MODULE FlightRowReady ----
\* @ref LLP 0100#b2
\* Occurrence-to-site routing and local value construction belong to the
\* caller. The graph maps each site to the writers it must observe.
EmptyView(sites) ==
  [ready |-> {}, value |-> [r \in sites |-> <<>>]]
CanCommit(view, completeSites, graph, r) ==
  r \in completeSites \ view.ready /\ graph[r] \subseteq view.ready
Install(view, r, result) ==
  [ready |-> view.ready \cup {r}, value |-> [view.value EXCEPT ![r] = result]]
====
