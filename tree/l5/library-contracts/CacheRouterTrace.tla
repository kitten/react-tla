---- MODULE CacheRouterTrace ----
EXTENDS CacheRouter, Sequences
CONSTANT Word
VARIABLE cursor
TraceVars == <<vars, cursor>>
TraceInit == Init /\ cursor = 0

Receive(e) ==
  CASE e.kind = "navigate" -> Navigate(e.route)
    [] e.kind = "settle" -> Settle(e.route)
    [] e.kind = "frame" -> Present(e.screen)
    [] e.kind = "peek" ->
         /\ e.screen = screen
         /\ UNCHANGED <<wanted, navigating, cache, screen, revealed, waitingFrame, previous>>
    [] e.kind = "drained" ->
         /\ e.screen = screen
         /\ IF cache[wanted] = Missing
            THEN screen.view = "content" /\ screen.pending
            ELSE screen = Frame("content", wanted, cache[wanted], FALSE)
         /\ UNCHANGED <<wanted, navigating, cache, screen, revealed, waitingFrame, previous>>
    [] OTHER -> FALSE

TraceNext ==
  /\ cursor < Len(Word) /\ cursor' = cursor + 1
  /\ Receive(Word[cursor + 1]) /\ UNCHANGED left
TraceSpec == TraceInit /\ [][TraceNext]_TraceVars

\* @ref LLP 0330#b6
ReplayRouter ==
  /\ CacheCorrespondence /\ LatestAtReveal /\ KeepRevealed /\ PendingUntilReveal
  /\ (cursor < Len(Word) => ENABLED TraceNext)
====
