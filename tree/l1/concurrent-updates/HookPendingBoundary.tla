---- MODULE HookPendingBoundary ----
EXTENDS Sequences
VARIABLES staged, sharedPending, durable
vars == <<staged, sharedPending, durable>>

Init == staged = <<>> /\ sharedPending = <<>> /\ durable = <<>>

Dispatch(call) ==
  /\ staged' = Append(staged, call)
  /\ UNCHANGED <<sharedPending, durable>>

Transfer ==
  /\ staged # <<>>
  /\ sharedPending' = sharedPending \o staged
  /\ staged' = <<>>
  /\ UNCHANGED durable

\* Both current and WIP see the same pending list. The durable copy survives
\* abandonment of WIP; only a render reading the hook can move the list.
Drain ==
  /\ durable' = durable \o sharedPending
  /\ sharedPending' = <<>>
  /\ UNCHANGED staged
====
