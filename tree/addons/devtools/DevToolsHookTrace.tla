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
OriginalPlan ==
  << <<"inject", "", 0, FALSE>>, <<"inject", "", 0, TRUE>>,
     <<"commit", "a", 3, TRUE>>, <<"commit", "b", 3, TRUE>>,
     <<"post", "b", 0, FALSE>>, <<"commit", "c", 3, TRUE>>,
     <<"unmount", "fiber1", 0, FALSE>>, <<"unmount", "fiber2", 0, FALSE>>,
     <<"commit", "b", 3, FALSE>>, <<"post", "b", 0, FALSE>>,
     <<"unmount", "fiber3", 0, FALSE>>, <<"commit", "a", 3, FALSE>>,
     <<"post", "a", 0, FALSE>>, <<"unmount", "fiber4", 0, FALSE>>,
     <<"commit", "c", 3, FALSE>>, <<"post", "c", 0, FALSE>> >>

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
  LET extended == Word[1].priorityProfile
      plan == IF extended THEN PriorityPlan ELSE OriginalPlan
  IN /\ Len(Word) = Len(plan)
     /\ IF cursor = 0 THEN TRUE
        ELSE LET row == Word[cursor]
                 e == plan[cursor]
                 captured == extended /\ cursor = 7
                 level == IF Word[1].dev THEN e[3] ELSE 0
                 renderer == IF cursor = 1 \/ (~extended /\ cursor \in {3,11,12,13}) THEN 1 ELSE 2
             IN /\ row.dev = Word[1].dev /\ row.priorityProfile = extended
                /\ input = [kind |-> e[1], id |-> renderer, item |-> e[2], flag |-> e[4]]
                /\ row.metadata = [priority |-> level, forwarded |-> IF renderer = 2 THEN level ELSE 0,
                                   didError |-> captured, captured |-> captured]
====
