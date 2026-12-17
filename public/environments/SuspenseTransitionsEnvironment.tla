---- MODULE SuspenseTransitionsEnvironment ----
\* Standard React consumer environment for SuspenseTransitionsContract (Q89).
\* Uses only SuspenseTransitionsContract's admitted public relations (Allows, Frame).
EXTENDS Naturals
CONSTANTS Identities, Values, MaxPublishes
VARIABLES visible, workKind, target, ready, publishes

ValidBounds ==
  /\ Identities # {}
  /\ 0 \notin Identities
  /\ \A id \in Identities : id \in Nat
  /\ Values # {}
  /\ 0 \notin Values
  /\ \A v \in Values : v \in Nat
  /\ MaxPublishes \in Nat /\ MaxPublishes >= 2
ASSUME ValidBounds

Frames == INSTANCE SuspenseTransitionsContract WITH visible <- visible

Empty == Frames!Frame("empty", 0, 0, FALSE, 0, 10, 10, FALSE)

Init ==
  /\ ValidBounds
  /\ visible = Empty
  /\ workKind = "none"
  /\ target = 0
  /\ ready = FALSE
  /\ publishes = 0

StartUrgent(val) ==
  /\ val \in Values
  /\ workKind' = "urgent"
  /\ target' = val
  /\ ready' = FALSE
  /\ UNCHANGED <<visible, publishes>>

\* This environment cannot start a second transition to supersede a pending one.
StartTransition(val) ==
  /\ workKind = "none"
  /\ val \in Values
  /\ workKind' = "transition"
  /\ target' = val
  /\ ready' = FALSE
  /\ UNCHANGED <<visible, publishes>>

Settle ==
  /\ workKind # "none"
  /\ ~ready
  /\ ready' = TRUE
  /\ UNCHANGED <<visible, workKind, target, publishes>>

PublishPreview ==
  /\ publishes < MaxPublishes
  /\ workKind = "transition"
  /\ visible.view = "content"
  /\ LET next == Frames!Frame("content", visible.identity, visible.value, TRUE,
                              target, visible.base, visible.optimistic, FALSE)
     IN /\ Frames!Allows(visible, next, "transition", FALSE)
        /\ visible' = next
        /\ publishes' = publishes + 1
        /\ UNCHANGED <<workKind, target, ready>>

PublishFallback ==
  /\ publishes < MaxPublishes
  /\ workKind # "none"
  /\ ~ready
  /\ LET next == Frames!Frame("fallback", visible.identity, visible.value,
                              workKind = "transition", target,
                              visible.base, visible.optimistic, FALSE)
     IN /\ Frames!Allows(visible, next, workKind, FALSE)
        /\ visible' = next
        /\ publishes' = publishes + 1
        /\ UNCHANGED <<workKind, target, ready>>

PublishResult(id) ==
  /\ publishes < MaxPublishes
  /\ workKind # "none"
  /\ ready
  /\ id \in Identities
  /\ LET next == Frames!Frame("content", id, target, FALSE,
                              target, visible.base, visible.optimistic, FALSE)
     IN /\ Frames!Allows(visible, next, workKind, TRUE)
        /\ visible' = next
        /\ workKind' = "none"
        /\ target' = 0
        /\ ready' = FALSE
        /\ publishes' = publishes + 1

Quiescent == workKind = "none" /\ ~visible.pending /\ ~visible.actionPending
====
