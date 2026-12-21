---- MODULE FlightSplitGreeting ----
CONSTANTS Profile, Replay, EmptyArg, Fault
VARIABLES prof, replay, empty, main, side, binary, ends, closed, read, logged
vars == <<prof, replay, empty, main, side, binary, ends, closed, read, logged>>

\* "owner" includes the prior origin and first time recipe, if present.
\* "args" includes the console stack, and the optional binary's alias model.
\* "tail" includes the host stack and, if profiled, the final time recipe.
Init ==
  /\ prof \in Profile
  /\ replay \in Replay
  /\ empty \in EmptyArg
  /\ main = "start" /\ side = "start"
  /\ ends = {} /\ closed = FALSE /\ read = FALSE
  /\ logged = FALSE /\ binary = FALSE

NextMain ==
  /\ main # "root"
  /\ main' = IF main = "start" THEN "attach" ELSE "root"
  /\ UNCHANGED <<prof, replay, empty, side, binary, ends, closed, read, logged>>

NextSide ==
  /\ side # "tail"
  /\ side' = CASE side = "start" -> "owner"
               [] side = "owner" -> IF empty THEN "comma" ELSE "args"
               [] side = "comma" -> "args"
               [] side = "args" -> "console"
               [] side = "console" /\ prof -> "host"
               [] OTHER -> "tail"
  /\ binary' = (binary \/ side = "comma")
  /\ logged' = (logged \/ (side = "args" /\ replay /\ ~(Fault = "main gates log" /\ main # "root")))
  /\ UNCHANGED <<prof, replay, empty, main, ends, closed, read>>

BothEnded(es) == es = {"main", "debug"}

End(c) ==
  /\ c \notin ends
  /\ IF c = "main" THEN main = "root" ELSE side = "tail"
  /\ ends' = ends \cup {c}
  /\ closed' = (BothEnded(ends') \/ Fault = "early close")
  /\ binary' = (binary \/ (Fault = "cross suffix" /\ c = "main" /\ side = "comma"))
  /\ UNCHANGED <<prof, replay, empty, main, side, read, logged>>

Ready == main = "root" /\ side = "tail"
ReadEnabled ==
  /\ ~read
  /\ Ready \/ (Fault = "skip tail" /\ main = "root" /\ side = "owner")
  /\ Fault # "replay gates read" \/ logged

Read ==
  /\ ReadEnabled
  /\ read' = TRUE
  /\ UNCHANGED <<prof, replay, empty, main, side, binary, ends, closed, logged>>

Done == closed /\ read
Work == NextMain \/ NextSide \/ (\E c \in {"main", "debug"}: End(c)) \/ Read
Next == Work \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0119#b2 @invariant INV-SPLITGREETING-SUFFIX
SameEndpointSuffix == binary = (empty /\ side \in {"args", "console", "host", "tail"})

\* @ref LLP 0119#b3 @invariant INV-SPLITGREETING-READY
Observation == /\ read => Ready
               /\ Ready /\ ~read => ENABLED (Read /\ Next /\ read')

\* @ref LLP 0119#b3 @invariant INV-SPLITGREETING-REPLAY
ReplayCut == logged = (replay /\ side \in {"console", "host", "tail"})

\* @ref LLP 0119#b4 @invariant INV-SPLITGREETING-END
CloseCut ==
  /\ closed = BothEnded(ends)
  /\ "main" \in ends => main = "root"
  /\ "debug" \in ends => side = "tail"

MainEdge == <<main, main'>> \in {<<"start","attach">>, <<"attach","root">>}
DebugEdge ==
  <<side, side'>> \in
    {<<"start","owner">>, <<"owner", IF empty THEN "comma" ELSE "args">>,
     <<"comma","args">>, <<"args","console">>,
     <<"console", IF prof THEN "host" ELSE "tail">>, <<"host","tail">>}
AtEnd(c) == IF c = "debug" THEN side = "tail" ELSE main = "root"
ReaderEdge ==
  /\ UNCHANGED <<prof, replay, empty>>
  /\ \/ MainEdge /\ UNCHANGED <<side, ends, read>>
     \/ DebugEdge /\ UNCHANGED <<main, ends, read>>
     \/ /\ UNCHANGED <<main, side, read>>
        /\ \E c \in {"debug", "main"} \ ends : AtEnd(c) /\ ends' = {c} \cup ends
     \/ Ready /\ ~read /\ read' /\ UNCHANGED <<main, side, ends>>
     \/ closed /\ read /\ UNCHANGED vars

\* @ref LLP 0119#b4 @invariant INV-SPLITGREETING-DRAIN
CanDrain ==
  /\ Done \/ ENABLED (Work /\ Next /\ vars' # vars)
  /\ main # "root" => ENABLED (NextMain /\ Next /\ MainEdge)
  /\ side # "tail" => ENABLED (NextSide /\ Next /\ DebugEdge)
  /\ \A c \in {"debug", "main"} \ ends :
       AtEnd(c) => ENABLED (End(c) /\ Next /\ c \in ends')
  /\ ~ENABLED (Next /\ ~ReaderEdge)

\* @ref LLP 0119#b5
NoDebugFirst == ~(logged /\ main = "start" /\ ends = {"debug"})
\* @ref LLP 0119#b5
NoMainFirst == ~(main = "root" /\ side = "start" /\ ends = {"main"} /\ ~read)
\* @ref LLP 0119#b5
NoLateRead == ~(closed /\ ~read)
\* @ref LLP 0119#b5
NoConsoleBeforeTail == ~(side = "console" /\ logged /\ main = "root" /\ ~read /\ ends = {})

====
