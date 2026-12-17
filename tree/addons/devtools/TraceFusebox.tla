---- MODULE TraceFusebox ----
EXTENDS Naturals, Sequences
CONSTANT Tabs
VARIABLE idx
Start == idx \in DOMAIN Tabs
Hold == UNCHANGED idx
T == Tabs[idx]

\* @ref LLP 0328#b15
HostTab ==
  /\ Len(Tabs) = 3
  /\ T.tab = <<"components","profiler","suspense">>[idx]
  /\ T.route = <<1, 3*idx-2, 3*idx-1, 3*idx-1>>
  /\ T.label = T.tab

\* @ref LLP 0328#b15
HostCleanup ==
  /\ T.shutdown = 1
  /\ T.after = <<0,1>>
  /\ T.closed = <<0,0>>
  /\ T.late = 0
====
