---- MODULE RenderCommitContract ----
\* Import Begin/Mutation/Layout/Passive with ordered snapshot sequences.
\* No exploration budget constrains these actions.
EXTENDS Integers, Sequences

VARIABLES screen, ticket, window, events, painted
vars == <<screen, ticket, window, events, painted>>
Empty == [id |-> 0, values |-> <<>>]
Event(node, slot, kind) == [node |-> node, slot |-> slot, kind |-> kind]
Init == /\ screen = Empty /\ ticket = Empty
        /\ window = "idle" /\ events = <<>> /\ painted = 0

Begin(batch) ==
  /\ window = "idle" /\ batch.id > screen.id
  /\ ticket' = batch /\ window' = "mutation"
  /\ UNCHANGED <<screen, events, painted>>

Kinds(log, allowed) == \A i \in DOMAIN log : log[i].kind \in allowed

\* Node numbers are chain positions. Removed subtrees are a suffix.
\* For cleanups, walk the removed suffix top-down before the surviving prefix.
WalkBefore(a, b, deleting) ==
  IF a.node = b.node THEN a.slot < b.slot
  ELSE IF deleting /\ a.node > Len(ticket.values)
       THEN b.node <= Len(ticket.values) \/ a.node < b.node
       ELSE b.node <= Len(ticket.values) /\ a.node > b.node

WalkOrder(log, kind, deleting) ==
  LET same == SelectSeq(log, LAMBDA e: e.kind = kind)
  IN \A i \in 1..(Len(same) - 1) : WalkBefore(same[i], same[i + 1], deleting)

Mutation(log) ==
  /\ window = "mutation"
  /\ Kinds(log, {"layout-clean", "insertion"})
  /\ WalkOrder(log, "layout-clean", TRUE)
  /\ screen' = ticket /\ window' = "layout" /\ events' = log
  /\ UNCHANGED <<ticket, painted>>

Layout(log, hasPassive) ==
  /\ window = "layout"
  /\ Kinds(log, {"layout-setup"})
  /\ WalkOrder(log, "layout-setup", FALSE)
  /\ window' = IF hasPassive THEN "passive" ELSE "idle"
  /\ events' = events \o log
  /\ UNCHANGED <<screen, ticket, painted>>

Passive(log) ==
  /\ window = "passive"
  /\ Kinds(log, {"passive-clean", "passive-setup"})
  /\ WalkOrder(log, "passive-clean", TRUE)
  /\ WalkOrder(log, "passive-setup", FALSE)
  /\ \A i,j \in DOMAIN log : (i < j /\ log[i].kind = "passive-setup") => log[j].kind = "passive-setup"
  /\ events' = events \o log /\ window' = "idle"
  /\ UNCHANGED <<screen, ticket, painted>>

Paint ==
  /\ window \in {"idle", "passive"} /\ screen.id > painted
  /\ painted' = screen.id
  /\ UNCHANGED <<screen, ticket, window, events>>

Behavior(next) == Init /\ [][next]_vars
====
