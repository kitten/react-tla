---- MODULE SuspenseTransitionsContract ----
VARIABLE visible

Frame(view, identity, value, pending, input, base, optimistic, actionPending) ==
  [view |-> view, identity |-> identity, value |-> value, pending |-> pending,
   input |-> input, base |-> base, optimistic |-> optimistic, actionPending |-> actionPending]

Empty == Frame("empty", 0, 0, FALSE, 0, 10, 10, FALSE)
Init == visible = Empty

\* Evidence is supplied by the caller, not stored or bounded by this interface.
Allows(before, after, kind, complete) ==
  /\ after.view \in {"content", "fallback"}
  /\ (after.view = "fallback" =>
        /\ (before.view = "content" => kind = "urgent")
        /\ after.identity = before.identity
        /\ after.value = before.value)
  /\ (~complete => after.value = before.value)
  /\ (complete => after.view = "content" /\ ~after.pending /\ ~after.actionPending)
  /\ (before.identity # 0 => after.identity = before.identity)

Publish(after, kind, complete) ==
  /\ Allows(visible, after, kind, complete)
  /\ visible' = after
====
