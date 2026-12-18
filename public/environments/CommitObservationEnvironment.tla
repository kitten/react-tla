---- MODULE CommitObservationEnvironment ----
EXTENDS Integers, Sequences, FiniteSets
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0, requests <- <<>>,
     visible <- 0, attached <- {}, phase <- "", callbacks <- <<>>, painted <- 0, retired <- {}
S == INSTANCE StrictModeContract WITH Values <- {}, MaxEffects <- 0, observation <- 0
A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {}, observation <- 0

\* @ref LLP 0451#b1
\* Two retained readers of the same source. No new child request.
StoreRefresh(before, after, current) ==
  /\ before.id > 0 /\ after.id = before.id + 1
  /\ R!Consistent(before) /\ R!Consistent(after)
  /\ after.storeReads = <<current, current>>
  /\ after.applied = before.applied /\ after.children = before.children
  /\ after.context = before.context

\* One layout and passive slot per retained chain node. Deletion removes
\* a suffix. Dependency tokens are supplied independently of the callback log.
RECURSIVE Walk(_, _, _, _)
Walk(old, new, index, kind) ==
  IF index = 0 THEN <<>>
  ELSE LET rest == Walk(old, new, index - 1, kind)
           event == <<<<kind, index>>>>
       IN IF old[index] = new[index] THEN rest ELSE event \o rest

\* Deletions precede retained updates, both before setups.
Cleanup(old, new, kind) ==
  LET ids == [i \in 1..Len(old) |-> i]
      removed == SelectSeq(ids, LAMBDA i : i > Len(new))
      retained == IF Len(old) > Len(new) THEN SubSeq(old, 1, Len(new)) ELSE old
  IN [j \in DOMAIN removed |-> <<kind, removed[j]>>] \o Walk(retained, new, Len(retained), kind)
Setup(old, new, kind) ==
  LET ids == [i \in 1..Len(new) |-> Len(new) - i + 1]
      changed == SelectSeq(ids, LAMBDA i: IF i > Len(old) THEN TRUE ELSE old[i] # new[i])
  IN [j \in DOMAIN changed |-> <<kind, changed[j]>>]
Callbacks(old, new, layout, passive) ==
  /\ layout = Cleanup(old, new, "layout-clean") \o Setup(old, new, "layout-setup")
  /\ passive = Cleanup(old, new, "passive-clean") \o Setup(old, new, "passive-setup")

\* @ref LLP 0451#b2
CoordinatedReveal(before, after, retired, outside, inside) ==
  /\ \A path \in {before.path, after.path} :
       Len(path) > 0 /\ \A i \in DOMAIN path : path[i] \in {"visible", "hidden"}
  /\ ~A!Visible(before.path) /\ A!Visible(after.path)
  /\ A!Lifetime(before.key, after.key, before.token, after.token, retired)
  /\ A!Paired(outside, inside)
StrictWord(events) ==
  IF Len(events) = 0 THEN FALSE ELSE
  /\ events[1].operation = "mount"
  /\ \A i \in DOMAIN events :
      /\ events[i].dev = events[1].dev /\ events[i].strict = events[1].strict
      /\ S!Allows(events[i])
      /\ IF i = Len(events) THEN events[i].replayWindow.outcome # "seen"
         ELSE /\ S!Follows(events[i], events[i+1])
              /\ events[i].operation # "unmount"
              /\ events[i+1].operation \in {"update","unmount"}
====
