---- MODULE RootTreeBoundary ----
EXTENDS Integers, Sequences, FiniteSets
VARIABLES requests, store, ready
Init == requests = <<>> /\ store = 0 /\ ready = TRUE
\* @ref LLP 0060#b3
Submit(request) ==
  /\ Cardinality({request.children[i][1] : i \in DOMAIN request.children}) = Len(request.children)
  /\ requests' = Append(requests, request)
  /\ UNCHANGED <<store, ready>>
Notify(version) ==
  /\ version # store /\ store' = version
  /\ UNCHANGED <<requests, ready>>
SetReady(flag) ==
  /\ ready # flag /\ ready' = flag
  /\ UNCHANGED <<requests, store>>

\* One root, a fixed provider/spine with two readers, and one keyed list.
\* Spine positions and sibling lifetimes are disjoint coordinates of the tree.
Spine == <<[parent |-> 0, role |-> "root"],
           [parent |-> 1, role |-> "provider"],
           [parent |-> 2, role |-> "reader"],
           [parent |-> 3, role |-> "reader"]>>
Owners == <<1, 1>>
Reads(version) == <<version, version>>
Member(xs) == {xs[i] : i \in DOMAIN xs}
EffectBranch(frame) == \E c \in Member(frame.children) : c[1] = <<"a", "item">>
Descriptions(xs) == [i \in DOMAIN xs |-> xs[i][1]]
Names(xs) == {c[2] : c \in Member(xs)}
Reconcile(old, requested, generation) ==
  [i \in DOMAIN requested |->
    LET match == {c \in Member(old) : c[1] = requested[i]}
    IN <<requested[i], IF match = {} THEN <<generation, i>>
                       ELSE (CHOOSE c \in match : TRUE)[2]>>]
Fresh(old, new) == SelectSeq([i \in DOMAIN new |-> new[i][2]], LAMBDA n: n \notin Names(old))
Retired(old, new) == Fresh(new, old)

ContextFrame(frame) == [id |-> frame.id, providers |-> IF frame.id = 0 THEN <<>> ELSE <<frame.context>>,
                         owners |-> IF frame.id = 0 THEN <<>> ELSE Owners, readings |-> frame.contextReads]
StoreFrame(frame) == [id |-> frame.id, values |-> frame.storeReads]
====
