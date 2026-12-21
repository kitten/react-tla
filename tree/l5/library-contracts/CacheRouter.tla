---- MODULE CacheRouter ----
EXTENDS Naturals
\* React bd1b10d8245d: public useTransition and Suspense observations.
CONSTANTS Budget, Routes
VARIABLES wanted, navigating, cache, screen, revealed, waitingFrame, previous, left
vars == <<wanted, navigating, cache, screen, revealed, waitingFrame, previous, left>>
Boundary == INSTANCE SuspenseContract
  WITH Identities <- {1}, observation <- screen
Transition == INSTANCE TransitionsContract
  WITH Values <- {}, Requests <- Routes, MaxCallbackCount <- 0,
       MaxOptimisticLength <- 0, WaitingQueueLength <- 0, observation <- screen
Frames == INSTANCE SuspenseTransitionsContract WITH visible <- screen

Missing == 0
Home == 1
Identity == 1
Frame(view, route, value, pending) ==
  [view |-> view, route |-> route, value |-> value, pending |-> pending]
PublicFrame(frame) ==
  Frames!Frame(frame.view, IF frame.view = "empty" THEN 0 ELSE Identity,
              frame.value, frame.pending, 0, 10, 10, FALSE)

Init ==
  /\ wanted = Home /\ navigating = FALSE
  /\ cache = [route \in Routes |-> IF route = Home THEN Home + 10 ELSE Missing]
  /\ screen = Frame("empty", 0, Missing, FALSE) /\ previous = screen
  /\ revealed = FALSE /\ waitingFrame = FALSE /\ left = Budget

Navigate(route) ==
  /\ screen.view = "content"
  /\ route \in Routes /\ route # wanted
  /\ wanted' = route /\ navigating' = TRUE
  /\ revealed' = FALSE /\ waitingFrame' = FALSE
  /\ UNCHANGED <<cache, screen, previous>>

Settle(route) ==
  /\ route \in Routes /\ cache[route] = Missing
  /\ cache' = [cache EXCEPT ![route] = route + 10]
  /\ revealed' = FALSE /\ waitingFrame' = FALSE
  /\ UNCHANGED <<wanted, navigating, screen, previous>>

Present(view) ==
  LET complete == view.view = "content" /\ ~view.pending
                   /\ (view.route # screen.route \/ view.route = wanted)
      presentation == PublicFrame(view)
      before == PublicFrame(screen)
      started == IF navigating THEN {wanted} ELSE {}
      shown == IF view.pending THEN started ELSE {}
  IN /\ Frames!Allows(before, presentation, "transition", complete)
     /\ (view.pending => started # {})
     /\ Transition!Pending(started, IF complete THEN {} ELSE started, shown)
     /\ IF view.view = "content"
        THEN IF complete
             THEN /\ view.route = wanted
                  /\ Boundary!ShowContent(
                        [identity |-> before.identity], Boundary!Content(Identity),
                        cache[view.route] # Missing, Identity)
                  /\ view.value = cache[view.route]
             ELSE /\ screen.view = "content" /\ view.route = screen.route
        ELSE view.route = screen.route
     /\ screen' = view /\ previous' = screen /\ revealed' = complete
     /\ waitingFrame' = (~complete /\ started # {})
     /\ navigating' = (navigating /\ ~complete)
     /\ UNCHANGED <<wanted, cache>>

Presentations ==
  {Frame("content", route, cache[key], FALSE) : route, key \in Routes}
  \cup {Frame(screen.view, screen.route, cache[key], TRUE) : key \in Routes}
  \cup {Frame(screen.view, screen.route, screen.value, FALSE),
        Frame("fallback", screen.route, screen.value, TRUE)}

Next ==
  /\ left > 0 /\ left' = left - 1
  /\ \/ \E route \in Routes: Navigate(route) \/ Settle(route)
      \/ \E view \in Presentations: Present(view)
Spec == Init /\ [][Next]_vars
BudgetedStep == Next /\ left' + 1 = left

\* @ref LLP 0330#b1
CacheCorrespondence ==
  /\ (screen.view = "content" => cache[screen.route] # Missing /\ screen.value = cache[screen.route])
  /\ (left > 0 =>
       \A r \in Routes : cache[r] = Missing =>
         ENABLED (Settle(r) /\ BudgetedStep /\ cache' = [cache EXCEPT ![r] = r + 10] /\
                  UNCHANGED <<wanted, navigating, screen, previous>> /\ ~revealed' /\ ~waitingFrame'))

\* @ref LLP 0330#b2
LatestAtReveal ==
  /\ (revealed => screen.route = wanted)
  /\ (left > 0 /\ screen.view = "content" =>
       \A r \in Routes \ {wanted} :
         ENABLED (Navigate(r) /\ BudgetedStep /\ wanted' = r /\ navigating' /\ UNCHANGED <<cache, screen, previous>> /\
                  ~revealed' /\ ~waitingFrame'))
  /\ (left > 0 /\ cache[wanted] # Missing =>
       LET ready == Frame("content", wanted, cache[wanted], FALSE)
       IN ENABLED (Present(ready) /\ BudgetedStep /\ screen' = ready /\ previous' = screen /\
                   revealed' /\ ~waitingFrame' /\ ~navigating'))

\* @ref LLP 0330#b3
KeepRevealed == previous.view = "content" => screen.view = "content"

\* @ref LLP 0330#b4
PendingUntilReveal ==
  /\ (waitingFrame => screen.pending)
  /\ (left > 0 /\ navigating =>
       LET pending == [screen EXCEPT !.pending = TRUE]
       IN ENABLED (Present(pending) /\ BudgetedStep /\ screen' = pending /\ previous' = screen /\
                   navigating' /\ waitingFrame' /\ ~revealed'))
====
