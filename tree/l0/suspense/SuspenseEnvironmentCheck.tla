---- MODULE SuspenseEnvironmentCheck ----
EXTENDS Naturals
CONSTANTS Identities, MaxSteps
VARIABLES screen, ready, pending, steps, mountedId, lastRevealReady, sawHiddenAfterReveal

Env == INSTANCE SuspenseEnvironment
  WITH Identities <- Identities, MaxSteps <- MaxSteps
ASSUME Env!ValidBounds

Init ==
  /\ Env!Init
  /\ mountedId = 0
  /\ lastRevealReady = TRUE
  /\ sawHiddenAfterReveal = FALSE

SuspendStep ==
  /\ Env!Suspend
  /\ UNCHANGED <<mountedId, lastRevealReady, sawHiddenAfterReveal>>

SettleStep ==
  /\ Env!Settle
  /\ UNCHANGED <<mountedId, lastRevealReady, sawHiddenAfterReveal>>

InvalidateStep ==
  /\ Env!Invalidate
  /\ UNCHANGED <<mountedId, lastRevealReady, sawHiddenAfterReveal>>

FallbackStep ==
  /\ Env!ShowFallback
  /\ sawHiddenAfterReveal' = (sawHiddenAfterReveal \/ (mountedId # 0 /\ screen'.view = "fallback"))
  /\ UNCHANGED <<mountedId, lastRevealReady>>

RevealStep ==
  \E id \in Identities :
    /\ Env!Reveal(id)
    /\ mountedId' = IF mountedId = 0 THEN id ELSE mountedId
    /\ lastRevealReady' = ready
    /\ UNCHANGED sawHiddenAfterReveal

Next ==
  \/ SuspendStep
  \/ SettleStep
  \/ InvalidateStep
  \/ FallbackStep
  \/ RevealStep

\* @ref LLP 0020#b6 @source DERIVED
RevealRequiresReadyAndStableIdentity ==
  /\ lastRevealReady
  /\ (screen.view = "content" =>
        /\ screen.identity \in Identities
        /\ screen.identity = mountedId)

\* @ref LLP 0020#b6 @source DERIVED
FallbackRetainsMountedIdentity ==
  screen.view = "fallback" => screen.identity = mountedId
====
