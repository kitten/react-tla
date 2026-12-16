---- MODULE SuspenseEnvironment ----
\* Standard React consumer environment for SuspenseContract (Q89).
\* Uses only SuspenseContract's admitted public relations (Content, ShowContent).
EXTENDS Naturals
CONSTANTS Identities, MaxSteps
VARIABLES screen, ready, pending, steps

ValidBounds ==
  /\ Identities # {}
  /\ 0 \notin Identities
  /\ \A id \in Identities : id \in Nat
  /\ MaxSteps \in Nat /\ MaxSteps >= 2
ASSUME ValidBounds

Empty == [view |-> "empty", identity |-> 0]
FallbackOf(before) == [view |-> "fallback", identity |-> before.identity]

Boundary == INSTANCE SuspenseContract
  WITH Identities <- Identities, observation <- screen

Init ==
  /\ ValidBounds
  /\ screen = Empty
  /\ ready = FALSE
  /\ pending = FALSE
  /\ steps = 0

Suspend ==
  /\ steps < MaxSteps
  /\ ~ready
  /\ pending' = TRUE
  /\ steps' = steps + 1
  /\ UNCHANGED <<screen, ready>>

Settle ==
  /\ steps < MaxSteps
  /\ ~ready
  /\ ready' = TRUE
  /\ steps' = steps + 1
  /\ UNCHANGED <<screen, pending>>

Invalidate ==
  /\ steps < MaxSteps
  /\ ready
  /\ ready' = FALSE
  /\ steps' = steps + 1
  /\ UNCHANGED <<screen, pending>>

ShowFallback ==
  /\ steps < MaxSteps
  /\ (~ready \/ pending)
  /\ screen' = FallbackOf(screen)
  /\ pending' = TRUE
  /\ steps' = steps + 1
  /\ UNCHANGED ready

Reveal(id) ==
  /\ steps < MaxSteps
  /\ id \in Identities
  /\ Boundary!ShowContent(screen, Boundary!Content(id), ready, id)
  /\ screen' = Boundary!Content(id)
  /\ pending' = FALSE
  /\ steps' = steps + 1
  /\ UNCHANGED ready

Step ==
  \/ Suspend
  \/ Settle
  \/ Invalidate
  \/ ShowFallback
  \/ \E id \in Identities : Reveal(id)

Settled == screen.view = "content" /\ ~pending
====
