---- MODULE CommitTicket ----
EXTENDS Naturals, Sequences
CONSTANT Depth
VARIABLES stage, dev, drop, commit, attempt, cut, sealed, exposed, provider, effects,
          ref, loaded, stopped, callbacks, layouts, paid, screen, finished, owes, window,
          target, held, slot, painted

C == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 2, NodeIds <- {1,2},
     phase <- window, commits <- loaded, layouts <- layouts, owed <- paid,
     passive <- owes, tree <- screen, finished <- finished
F == INSTANCE EffectsRefsContract WITH published <- target, refValue <- held, window <- slot
O == INSTANCE CommitObservationEnvironment
lifecycle == <<window, loaded, layouts, paid, owes, screen, finished>>
attachment == <<target, held, slot>>
vars == <<stage, dev, drop, commit, attempt, cut, sealed, exposed, provider, effects,
          ref, lifecycle, stopped, callbacks, attachment, painted>>

\* One chain with one slot of each kind. The second commit changes both
\* dependencies, the third removes the subtree. The ref belongs to the root.
Chain(i) == IF i \in {1,2} THEN [n \in 1..Depth |-> i] ELSE <<>>
Nodes == IF commit = 3 THEN <<>> ELSE [n \in 1..Depth |-> n]
Target == IF commit = 3 THEN "clear" ELSE "root"
Events(kind, deleting) ==
  [i \in 1..Depth |-> <<kind, IF deleting THEN i ELSE Depth-i+1>>]
Log(clean, setup) ==
  (IF commit = 1 THEN <<>> ELSE Events(clean, commit = 3)) \o
  (IF commit = 3 THEN <<>> ELSE Events(setup, FALSE))
History == <<commit, dev, drop, cut, attempt, sealed, stopped>>
Init ==
  /\ stage = "start" /\ commit = 1 /\ attempt = 0 /\ cut = 0 /\ sealed = 0
  /\ exposed = 0 /\ provider = 0 /\ effects = 0 /\ stopped = {}
  /\ dev \in BOOLEAN /\ drop \in BOOLEAN /\ painted = 0
  /\ callbacks = <<>> /\ ref = "clear"
  /\ C!Init /\ F!Init

Start ==
  /\ stage = "start" /\ stage' = "yield"
  /\ attempt' = attempt + 1 /\ cut' = commit
  /\ UNCHANGED <<commit, dev, drop, sealed, stopped, exposed, effects, provider,
                 ref, lifecycle, callbacks, attachment, painted>>
Resume ==
  /\ stage = "yield"
  /\ LET abandon == drop /\ commit = 2 /\ stopped = {}
     IN /\ stage' = IF abandon THEN "start" ELSE "before"
        /\ stopped' = IF abandon THEN {attempt} ELSE stopped
        /\ sealed' = IF abandon THEN sealed ELSE attempt
        /\ effects' = effects
  /\ UNCHANGED <<commit, dev, drop, cut, attempt, exposed, provider, ref,
                 lifecycle, callbacks, attachment, painted>>
Begin ==
  /\ stage = "before" /\ stage' = "mutate"
  /\ C!Begin(Nodes, TRUE)
  /\ UNCHANGED <<History, exposed, effects, provider, ref, callbacks, attachment, painted>>
Mutate ==
  /\ stage = "mutate" /\ stage' = "layout"
  /\ C!Mutate /\ F!Publish(Target)
  /\ exposed' = sealed /\ provider' = cut
  /\ ref' = IF commit = 3 THEN "clear" ELSE ref
  /\ UNCHANGED <<History, effects, callbacks, painted>>
Layout ==
  /\ stage = "layout" /\ stage' = "passive"
  /\ C!Layout /\ F!Finish
  /\ ref' = Target
  /\ callbacks' = Log("layout-clean", "layout-setup")
  /\ UNCHANGED <<History, exposed, effects, provider, painted>>
Passive ==
  /\ stage = "passive" /\ stage' = IF dev /\ commit = 1 THEN "replay" ELSE "paint"
  /\ C!Flush
  /\ effects' = exposed
  /\ callbacks' = <<callbacks, Log("passive-clean", "passive-setup")>>
  /\ UNCHANGED <<History, exposed, provider, ref, attachment, painted>>
Replay ==
  /\ stage = "replay" /\ stage' = "paint"
  /\ exposed' = exposed
  /\ UNCHANGED <<History, effects, provider, ref, lifecycle, callbacks, attachment, painted>>
Paint ==
  /\ stage = "paint" /\ stage' = IF commit = 3 THEN "done" ELSE "start"
  /\ painted' = commit /\ commit' = commit+1
  /\ UNCHANGED <<dev, drop, cut, attempt, sealed, stopped, exposed, effects, provider,
                 ref, lifecycle, callbacks, attachment>>
Next == Start \/ Resume \/ Begin \/ Mutate \/ Layout \/ Passive \/ Replay \/ Paint
Spec == Init /\ [][Next]_vars

\* @ref LLP 0451#b1
OneTicket ==
  /\ exposed \notin stopped /\ effects \notin stopped
  /\ loaded = painted + (IF stage \in {"mutate","layout","passive","replay","paint"} THEN 1 ELSE 0)
  /\ (stage \in {"layout","passive","replay","paint"} =>
        /\ provider = commit /\ exposed = attempt /\ exposed = sealed /\ screen = Nodes)
  /\ (stage = "done" => painted = 3 /\ held = "clear" /\ paid = 0)

\* @ref LLP 0451#b1
CompleteLog ==
  /\ ref = held
  /\ (stage \in {"replay","paint"} =>
        /\ effects = exposed
        /\ O!Callbacks(Chain(commit-1), Chain(commit), callbacks[1], callbacks[2]))

\* @ref LLP 0451#b1
EnabledTurn == stage = "done" \/ ENABLED Next

\* @ref LLP 0451#b2
ProfileChecks == Init =>
  LET before == [id |-> 1, applied |-> {1}, children |-> <<>>, context |-> 2,
                 contextReads |-> <<2,2>>, storeReads |-> <<0,0>>]
      now == [before EXCEPT !.id = 2, !.storeReads = <<1,1>>]
      hidden == [path |-> <<"visible","hidden">>, key |-> "a", token |-> 2]
      shown == [hidden EXCEPT !.path[2] = "visible"]
      event(op,v,w) == [operation |-> op, value |-> v, dev |-> TRUE, strict |-> TRUE,
                        layout |-> <<>>, passive |-> <<>>, replayWindow |-> w,
                        trace |-> <<<<"render",v>>,<<"render",v>>,<<"publish",v>>>>]
      seen == event("mount",0,[reader |-> "store", outcome |-> "seen", value |-> 1])
      update == event("update",1,[reader |-> "none", outcome |-> "none", value |-> 0])
  IN /\ O!StoreRefresh(before, now, 1)
     /\ ~O!StoreRefresh(before, [now EXCEPT !.storeReads[1] = 0], 1)
     /\ O!CoordinatedReveal(hidden, shown, {1}, 2, 2)
     /\ ~O!CoordinatedReveal(hidden, shown, {1}, 1, 2)
     /\ ~O!CoordinatedReveal(hidden, [shown EXCEPT !.key = "b", !.token = 1], {1}, 2, 2)
     /\ O!StrictWord(<<seen,update>>)
     /\ ~O!StrictWord(<<seen>>)
     /\ ~O!StrictWord(<<>>)
====
