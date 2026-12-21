---- MODULE DOMDispatch ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea
\* DOMPluginEventSystem.js:252-324,577-703,717-815; SyntheticEvent.js:31-140.
EXTENDS DOMDispatchContract
CONSTANTS Cases
VARIABLES topology, stop, index, queue, log, live, currentTarget, retained, nativeStop, syntheticStop
vars == <<topology, stop, index, queue, log, live, currentTarget, retained, nativeStop, syntheticStop>>
Wrapper(phase, path, direct) == [phase |-> phase, path |-> path, direct |-> direct]
LocalPath == <<"target", "parent">>
RouteAt(container) ==
  CASE topology = "portal" ->
         Route(container, "portal", LocalPath, {"root"}, [root |-> <<"parent">>])
    [] topology = "nested" ->
         Route(container, "inner", LocalPath, {}, [root |-> <<"outer">>])
    [] topology = "sibling" ->
         Route(container, "isolated", <<"target">>, {}, [x \in {} |-> <<>>])
    [] OTHER -> Route(container, "root", LocalPath, {}, [x \in {} |-> <<>>])

At(phase, container) == Wrapper(phase, RouteAt(container), FALSE)
Plain == <<At("capture", "root"), At("bubble", "root")>>
Portal == <<At("capture", "root"), At("capture", "portal"),
            At("bubble", "portal"), At("bubble", "root")>>
Nested == <<At("capture", "root"), At("capture", "inner"),
            At("bubble", "inner"), At("bubble", "root")>>
Sibling == <<At("capture", "isolated"), At("bubble", "isolated")>>
Scroll == <<At("capture", "root"), Wrapper("bubble", RouteAt("root"), TRUE)>>
Wrappers ==
  CASE topology = "plain" -> Plain
    [] topology = "portal" -> Portal
    [] topology = "nested" -> Nested
    [] topology = "sibling" -> Sibling
    [] topology = "scroll" -> Scroll

Start ==
  /\ index = 0
  /\ queue = <<>>
  /\ log = <<>>
  /\ live = FALSE
  /\ currentTarget = ""
  /\ retained = <<>>
  /\ nativeStop = 0
  /\ syntheticStop = FALSE

Init == topology \in Cases /\ stop \in {"none", "native", "synthetic"} /\ Start

Enter ==
  /\ ~live /\ index < Len(Wrappers)
  /\ nativeStop = 0
  /\ index' = index + 1
  /\ queue' = Handlers(Wrappers[index'])
  /\ live' = (queue' # <<>>)
  /\ UNCHANGED <<log, currentTarget, retained, nativeStop, syntheticStop>>

Invoke ==
  /\ live /\ currentTarget = "" /\ queue # <<>>
  /\ AllowedAfterStop(index, nativeStop, syntheticStop)
  /\ currentTarget' = Head(queue)
  /\ log' = Append(log, [phase |-> Wrappers[index].phase, target |-> currentTarget', wrapper |-> index])
  /\ queue' = Tail(queue)
  /\ UNCHANGED <<index, live, retained, nativeStop, syntheticStop>>

Return ==
  /\ currentTarget # ""
  /\ currentTarget' = ""
  /\ IF Len(log) = 1 /\ stop # "none"
      THEN /\ nativeStop' = index
           /\ syntheticStop' = (stop = "synthetic")
      ELSE UNCHANGED <<nativeStop, syntheticStop>>
  /\ UNCHANGED <<index, queue, log, live, retained>>

Leave ==
  /\ live /\ currentTarget = "" /\ (queue = <<>> \/ syntheticStop)
  /\ retained' = Append(retained, [identity |-> index, target |-> "target", current |-> currentTarget])
  /\ live' = FALSE
  /\ queue' = <<>>
  /\ UNCHANGED <<index, currentTarget, log, nativeStop, syntheticStop>>

Next == UNCHANGED <<topology, stop>> /\ (Enter \/ Invoke \/ Return \/ Leave)
Spec == Init /\ [][Next]_vars

\* Follow the handler list from the supplied logical path, independently
\* of the queue constructor. The prefix still needs a legal next step.
ExpectedHandlers(w) ==
  IF w.phase = "capture" THEN [j \in 1..Len(w.path) |-> w.path[Len(w.path) + 1 - j]]
  ELSE IF w.direct THEN <<w.path[1]>> ELSE w.path

DispatchStep ==
  /\ UNCHANGED <<topology, stop>>
  /\ IF ~live
       THEN /\ index < Len(Wrappers) /\ nativeStop = 0 /\ index' = index + 1
            /\ queue' = ExpectedHandlers(Wrappers[index + 1])
            /\ live' = (queue' # <<>>) /\ log' = log
       ELSE /\ index' = index
            /\ CASE currentTarget # "" -> live' /\ UNCHANGED <<queue, log>>
                 [] queue = <<>> \/ syntheticStop -> ~live' /\ queue' = <<>> /\ log' = log
                 [] OTHER -> /\ live' /\ queue' = Tail(queue)
                             /\ log' = Append(log, [phase |-> Wrappers[index].phase,
                                                    target |-> Head(queue), wrapper |-> index])

\* @ref LLP 0308#b1
PhaseOrder ==
  /\ (Init => topology \in Cases /\ stop \in {"none","native","synthetic"}
              /\ index = 0 /\ queue = <<>> /\ log = <<>> /\ ~live /\ currentTarget = ""
              /\ retained = <<>> /\ nativeStop = 0 /\ ~syntheticStop)
  /\ \A t \in Cases, s \in {"none","native","synthetic"} :
       ENABLED (topology' = t /\ stop' = s /\ index' = 0 /\ queue' = <<>>
                /\ log' = <<>> /\ live' = FALSE /\ currentTarget' = "" /\ retained' = <<>>
                /\ nativeStop' = 0 /\ syntheticStop' = FALSE /\ Init')
  /\ (ENABLED Next) = (live \/ (nativeStop = 0 /\ index < Len(Wrappers)))
  /\ ~ENABLED (Next /\ ~DispatchStep)
  /\ \A i \in 1..Len(Wrappers):
       LET actual == SelectSeq(log, LAMBDA item : item.wrapper = i)
           expected == ExpectedHandlers(Wrappers[i])
       IN /\ Len(actual) <= Len(expected)
          /\ \A j \in 1..Len(actual):
               actual[j] = [target |-> expected[j], phase |-> Wrappers[i].phase, wrapper |-> i]

\* @ref LLP 0308#b2
Stops ==
  /\ ~ENABLED (Next /\
       ~(IF currentTarget # "" /\ Len(log) = 1 /\ stop \in {"native","synthetic"}
         THEN nativeStop' = index /\ syntheticStop' = (stop # "native")
         ELSE UNCHANGED <<nativeStop, syntheticStop>>))
  /\ (nativeStop > 0 => \A i \in DOMAIN log : log[i].wrapper <= nativeStop)
  /\ (syntheticStop => Len(log) = 1)
  /\ (nativeStop > 0 /\ ~syntheticStop /\ ~live =>
        Len(log) = Len(Handlers(Wrappers[nativeStop])))

\* @ref LLP 0308#b3
EventLifetime ==
  /\ LET done == IF live THEN index - 1 ELSE index
         ids == SelectSeq([i \in 1..done |-> i], LAMBDA n : Wrappers[n].path # <<>>)
     IN retained = [i \in DOMAIN ids |-> [identity |-> ids[i], target |-> "target", current |-> ""]]
  /\ (currentTarget # "" => live /\ log[Len(log)].target = currentTarget)
  /\ ~ENABLED (Next /\ (IF currentTarget # "" THEN currentTarget' # ""
                        ELSE IF Len(log') > Len(log)
                          THEN queue = <<>> \/ currentTarget' # Head(queue) \/ currentTarget' # log'[Len(log')].target
                        ELSE currentTarget' # ""))

\* Derive the fixture paths independently of RouteAt and its bridge map.
\* A nested outer container sees its outer handler, while an ancestor
\* portal wrapper sees no local handlers at all.
FixturePath(i) ==
  CASE topology = "portal" /\ i \in {1,4} -> <<>>
    [] topology = "nested" /\ i \in {1,4} -> <<"outer">>
    [] topology = "sibling" -> <<"target">>
    [] OTHER -> <<"target","parent">>

\* @ref LLP 0308#b1
RootIsolation ==
  /\ LET count == IF topology \in {"portal","nested"} THEN 4 ELSE 2
     IN /\ Len(Wrappers) = count
        /\ \A i \in 1..count :
             Wrappers[i] = [phase |-> IF i * 2 <= count THEN "capture" ELSE "bubble",
                            path |-> FixturePath(i), direct |-> topology = "scroll" /\ i = 2]
  /\ (topology = "portal" => \A i \in DOMAIN log : log[i].wrapper \in {2, 3})
  /\ (topology = "sibling" => \A i \in DOMAIN log : log[i].target = "target")

====
