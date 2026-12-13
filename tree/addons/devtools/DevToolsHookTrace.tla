---- MODULE DevToolsHookTrace ----
EXTENDS DevToolsHook, Sequences
CONSTANT Word
VARIABLE cursor
traceVars == <<vars, cursor>>
TraceInit == Init /\ cursor = 0
TraceNext ==
  /\ cursor < Len(Word)
  /\ cursor' = cursor + 1
  /\ Receive(Word[cursor + 1].input)
  /\ UNCHANGED left
TraceSpec == TraceInit /\ [][TraceNext]_traceVars

\* @ref LLP 0328#b5 @invariant INV-DEVTOOLSREPLAY
Replay ==
  /\ (cursor < Len(Word) => ENABLED TraceNext)
  /\ (cursor > 0 =>
       /\ Word[cursor].state = state
       /\ Word[cursor].dispatch = dispatch)
====
