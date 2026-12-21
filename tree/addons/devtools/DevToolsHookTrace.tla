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
  /\ left = 0 /\ Registration /\ Membership /\ Routing
  /\ cursor \in 0..Len(Word)
  /\ IF cursor = 0 THEN InitialRecord
     ELSE /\ input = Word[cursor].input
          /\ state = Word[cursor].state
          /\ dispatch = Word[cursor].dispatch
  /\ IF cursor = Len(Word) THEN ~ENABLED TraceNext
     ELSE /\ ENABLED TraceNext
          /\ ~ENABLED (TraceNext /\ (cursor' # cursor + 1 \/ left' # 0 \/ prior' # state \/
                                    input' # Word[cursor + 1].input))

\* The expected priority word comes from the scheduled updates. Each entry
\* gives callback kind, payload identity, scheduler priority and mount flag.
PriorityPlan ==
  << <<"inject", "", 0, FALSE>>, <<"inject", "", 0, TRUE>>,
     <<"commit", "c", 1, TRUE>>, <<"commit", "d", 3, TRUE>>,
     <<"commit", "c", 2, TRUE>>, <<"unmount", "fiber1", 0, FALSE>>,
     <<"commit", "d", 3, FALSE>>, <<"post", "d", 0, FALSE>>,
     <<"commit", "d", 1, TRUE>>, <<"unmount", "fiber2", 0, FALSE>>,
     <<"commit", "d", 3, FALSE>>, <<"post", "d", 0, FALSE>>,
     <<"unmount", "fiber3", 0, FALSE>>, <<"commit", "c", 3, FALSE>>,
     <<"post", "c", 0, FALSE>> >>

\* @ref LLP 0328#b6
CommitMetadata ==
  /\ Len(Word) = (IF Word[1].priorityProfile THEN Len(PriorityPlan) ELSE 16)
  /\ IF cursor = 0 THEN TRUE
     ELSE LET row == Word[cursor]
              m == row.metadata
              extended == Word[1].priorityProfile
              captured == extended /\ cursor = 7
              level == IF extended THEN PriorityPlan[cursor][3] ELSE 3
           IN /\ (extended =>
                   LET e == PriorityPlan[cursor]
                   IN input = Event(e[1], IF cursor = 1 THEN 1 ELSE 2, e[2], e[4]))
              /\ (input.kind = "commit" =>
                    /\ m.didError = captured /\ m.captured = captured
                    /\ m.priority = (IF Word[1].dev THEN level ELSE 0)
                    /\ m.forwarded = (IF input.id \in state.attached THEN m.priority ELSE 0))
====
