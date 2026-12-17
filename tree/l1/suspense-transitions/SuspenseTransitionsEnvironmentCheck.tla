---- MODULE SuspenseTransitionsEnvironmentCheck ----
EXTENDS Naturals
CONSTANTS Identities, Values, MaxPublishes
VARIABLES visible, workKind, target, ready, publishes,
          mountedId, prevView, lastKind, lastComplete, sawUrgentFallbackAfterReveal

Env == INSTANCE SuspenseTransitionsEnvironment
  WITH Identities <- Identities, Values <- Values, MaxPublishes <- MaxPublishes
ASSUME Env!ValidBounds

Init ==
  /\ Env!Init
  /\ mountedId = 0
  /\ prevView = "empty"
  /\ lastKind = "none"
  /\ lastComplete = FALSE
  /\ sawUrgentFallbackAfterReveal = FALSE

StartUrgentStep ==
  \E val \in Values :
    /\ Env!StartUrgent(val)
    /\ UNCHANGED <<mountedId, prevView, lastKind, lastComplete, sawUrgentFallbackAfterReveal>>

StartTransitionStep ==
  \E val \in Values :
    /\ Env!StartTransition(val)
    /\ UNCHANGED <<mountedId, prevView, lastKind, lastComplete, sawUrgentFallbackAfterReveal>>

SettleStep ==
  /\ Env!Settle
  /\ UNCHANGED <<mountedId, prevView, lastKind, lastComplete, sawUrgentFallbackAfterReveal>>

PreviewStep ==
  /\ Env!PublishPreview
  /\ prevView' = visible.view
  /\ lastKind' = "transition"
  /\ lastComplete' = FALSE
  /\ UNCHANGED <<mountedId, sawUrgentFallbackAfterReveal>>

FallbackStep ==
  /\ Env!PublishFallback
  /\ prevView' = visible.view
  /\ lastKind' = workKind
  /\ lastComplete' = FALSE
  /\ sawUrgentFallbackAfterReveal' = (sawUrgentFallbackAfterReveal \/
       (visible.view = "content" /\ visible'.view = "fallback" /\ workKind = "urgent"))
  /\ UNCHANGED mountedId

ResultStep ==
  \E id \in Identities :
    /\ Env!PublishResult(id)
    /\ mountedId' = IF mountedId = 0 THEN id ELSE mountedId
    /\ prevView' = visible.view
    /\ lastKind' = workKind
    /\ lastComplete' = TRUE
    /\ UNCHANGED sawUrgentFallbackAfterReveal

Next ==
  \/ StartUrgentStep
  \/ StartTransitionStep
  \/ SettleStep
  \/ PreviewStep
  \/ FallbackStep
  \/ ResultStep

\* @ref LLP 0044#b7 @source DERIVED
ProtectedTransitionKeepsRevealed ==
  (prevView = "content" /\ lastKind = "transition") => visible.view = "content"

\* @ref LLP 0044#b7 @source DERIVED
CompleteClearsPendingAndKeepsIdentity ==
  /\ (lastComplete => visible.view = "content" /\ ~visible.pending /\ ~visible.actionPending /\ visible.value \in Values)
  /\ (mountedId # 0 => visible.identity = mountedId)

\* @ref LLP 0044#b7 @source DERIVED
FallbackKeepsPrimaryFields ==
  [][visible'.view = "fallback" => visible' = [visible EXCEPT !.view = "fallback"]]_visible
====
