---- MODULE Suspense ----
CONSTANTS Wakeables, Identities
VARIABLES observation, work, screen, signal
Public == INSTANCE SuspenseContract

Init ==
  /\ Public!Init
  /\ screen = Public!Empty
  /\ work = [phase |-> "render", blocked |-> {}, pingCache |-> {},
              retryCache |-> {}, settled |-> {}, requested |-> FALSE]
  /\ signal = [expectedPing |-> FALSE, expectedRetry |-> FALSE,
                ping |-> FALSE, retry |-> FALSE, expectedRequest |-> FALSE]

Record(kind, nextScreen, ready, id) ==
  /\ observation' = Public!Event(kind, screen, nextScreen, ready, id)
  /\ screen' = nextScreen

Throw(w) ==
  /\ work.phase = "render"
  /\ w \notin work.settled
  /\ work' = [work EXCEPT !.phase = "captured", !.blocked = {w},
                           !.pingCache = @ \cup {w}]
  /\ Record("suspend", screen, FALSE, 0)
  /\ UNCHANGED signal

CommitFallback ==
  /\ work.phase = "captured"
  /\ work' = [work EXCEPT !.phase = "waiting",
                           !.retryCache = @ \cup (work.blocked \ work.settled)]
  /\ Record("fallback", Public!Placeholder(screen), FALSE, 0)
  /\ UNCHANGED signal

Settle(w) ==
  /\ w \notin work.settled
  /\ LET ping == w \in work.pingCache
         retry == w \in work.retryCache
         pingSent == ping
         retrySent == retry
         captured == work.phase = "captured"
     IN /\ signal' = [expectedPing |-> ping, expectedRetry |-> retry,
                       ping |-> pingSent, retry |-> retrySent,
                       expectedRequest |-> work.requested \/ retry \/ (ping /\ captured)]
        /\ work' = [work EXCEPT !.settled = @ \cup {w},
                                 !.pingCache = @ \ {w},
                                 !.retryCache = @ \ {w},
                                 !.requested = @ \/ retrySent \/ (pingSent /\ captured)]
  /\ Record("settle", screen, FALSE, 0)

Retry ==
  /\ work.phase \in {"waiting", "captured"}
  /\ work.requested
  /\ work' = [work EXCEPT !.phase = "render", !.blocked = {}, !.requested = FALSE]
  /\ Record("try", screen, FALSE, 0)
  /\ UNCHANGED signal

CommitContent(id) ==
  /\ work.phase = "render"
  /\ screen.identity \in {0, id}
  /\ work' = [work EXCEPT !.phase = "shown"]
  /\ Record("content", Public!Content(id), work.phase = "render", id)
  /\ UNCHANGED signal

Update ==
  /\ work.phase = "shown"
  /\ work' = [work EXCEPT !.phase = "render"]
  /\ Record("try", screen, FALSE, 0)
  /\ UNCHANGED signal

Next ==
  \/ \E w \in Wakeables : Throw(w) \/ Settle(w)
  \/ \E id \in Identities : CommitContent(id)
  \/ CommitFallback \/ Retry \/ Update

\* @ref LLP 0020#b1
CaptureNotPublication == Public!Quiet(observation)
\* @ref LLP 0020#b2
FirstFallbackHasNoPrimary == Public!FirstFallback(observation)
\* @ref LLP 0020#b2
FallbackHides == Public!RetainedFallback(observation)
\* @ref LLP 0020#b3
PingDelivery == signal.ping = signal.expectedPing
\* @ref LLP 0020#b4
RetryDelivery == signal.retry = signal.expectedRetry
\* @ref LLP 0020#b4
RequestedAfterSignal == observation.kind = "settle" => work.requested = signal.expectedRequest
\* @ref LLP 0020#b5
NoUnfinishedReveal == Public!Reveal(observation)
====
