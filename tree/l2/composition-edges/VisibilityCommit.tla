---- MODULE VisibilityCommit ----
EXTENDS Naturals, Sequences

CONSTANTS Depth, Limit
ASSUME Depth \in Nat \ {0} /\ Limit \in Nat \ {0}
VARIABLES turn, dev, strict, draft, modes, shown, value, trace, replayLog,
          phase, commits, layouts, owed, passive, tree, finished,
          screen, ticket, window, events, painted,
          target, held, refWindow,
          placed, mounted, eStage, cause, kinds, deps, previous, installed, layout, passives

A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {},
                                    observation <- draft
K == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {}, observation <- trace
I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1}
W == INSTANCE RenderCommitContract
F == INSTANCE EffectsRefsContract WITH published <- target, refValue <- held, window <- refWindow
E == INSTANCE EffectsContract WITH MaxSlots <- 2, MaxDep <- 0, stage <- eStage

cv == <<phase, commits, layouts, owed, passive, tree, finished>>
wv == <<screen, ticket, window, events, painted>>
fv == <<target, held, refWindow>>
ev == <<placed, mounted, eStage, cause, kinds, deps, previous, installed, layout, passives>>
visible == <<modes, shown, value>>
vars == <<turn, dev, strict, draft, visible, trace, replayLog, cv, wv, fv, ev>>

Modes == [1..Depth -> {"hidden", "visible"}]
SlotKinds == <<"layout", "passive">>
Host(isShown) == IF isShown THEN "host" ELSE "clear"
HasPassive == draft.before # draft.show
FirstVisible == commits = 1 /\ draft.show
NeedsReplay == ~draft.before /\ draft.show /\ dev /\ strict

\* Code 1/2 is cleanup at layout/passive slot; code 3/4 is setup.
Decode(codes) ==
  LET used == SelectSeq(codes, LAMBDA c: c # 0)
  IN [i \in DOMAIN used |->
       CASE used[i] = 1 -> W!Event(1, 1, "layout-clean")
         [] used[i] = 2 -> W!Event(1, 2, "passive-clean")
         [] used[i] = 3 -> W!Event(1, 1, "layout-setup")
         [] OTHER       -> W!Event(1, 2, "passive-setup")]

StrictCallbacks(log) ==
  [i \in DOMAIN log |->
    <<IF log[i].kind \in {"layout-clean", "passive-clean"} THEN "cleanup" ELSE "setup",
      log[i].slot>>]

ActivityCallbacks(log) ==
  LET calls == StrictCallbacks(log)
  IN [i \in DOMAIN calls |-> calls[i][1]]

Init ==
  /\ turn = "ready" /\ dev \in BOOLEAN /\ strict \in BOOLEAN
  /\ modes = <<"hidden">> /\ shown = FALSE /\ value = 0
  /\ draft = [path |-> modes, before |-> FALSE, show |-> FALSE, prior |-> 0, next |-> 0]
  /\ trace = <<>> /\ replayLog = <<>>
  /\ I!Init /\ W!Init /\ F!Init /\ E!Init

Place ==
  /\ turn = "ready" /\ commits < Limit
  /\ E!Place(SlotKinds)
  /\ UNCHANGED <<turn, dev, strict, draft, visible, trace, replayLog, cv, wv, fv>>

Rearm ==
  /\ turn = "ready" /\ eStage = "gone" /\ commits < Limit
  /\ placed' = FALSE /\ mounted' = FALSE /\ eStage' = "open" /\ cause' = "none"
  /\ kinds' = <<"none", "none">> /\ deps' = <<0, 0>> /\ previous' = <<0, 0>>
  /\ installed' = E!NoEvents /\ layout' = E!EmptyList /\ passives' = E!EmptyList
  /\ UNCHANGED <<turn, dev, strict, draft, visible, trace, replayLog, cv, wv, fv>>

Begin(path) ==
  /\ turn = "ready" /\ commits < Limit /\ placed /\ eStage # "gone"
  /\ LET now == \A i \in DOMAIN path : path[i] = "visible"
         nextValue == value + 1
     IN /\ draft' = [path |-> path, before |-> shown, show |-> now, prior |-> value, next |-> nextValue]
        /\ I!Begin(<<1>>, shown # now)
        /\ W!Begin([id |-> screen.id + 1, values |-> <<nextValue>>])
        /\ trace' =
             IF commits = 0 /\ now
             THEN IF dev /\ strict THEN <<<<"render", nextValue>>, <<"render", nextValue>>>>
                  ELSE <<<<"render", nextValue>>>>
             ELSE <<>>
  /\ turn' = "mutate" /\ replayLog' = <<>>
  /\ UNCHANGED <<dev, strict, visible, fv, ev>>

Mutate ==
  /\ turn = "mutate"
  /\ LET hides == draft.before /\ ~draft.show
     IN /\ IF hides THEN E!Unmount ELSE UNCHANGED ev
        /\ LET clean == IF hides THEN Decode(layout') ELSE <<>>
           IN /\ W!Mutation(clean)
              /\ trace' = IF FirstVisible
                          THEN trace \o StrictCallbacks(clean) \o <<<<"publish", draft.next>>>>
                          ELSE trace
  /\ I!Mutate /\ F!Publish(Host(draft.show))
  /\ modes' = draft.path /\ shown' = draft.show /\ value' = draft.next
  /\ turn' = "layout"
  /\ UNCHANGED <<dev, strict, draft, replayLog>>

Layout ==
  /\ turn = "layout"
  /\ LET opens == ~draft.before /\ draft.show
     IN /\ IF opens THEN E!Mount(<<0, 0>>) ELSE UNCHANGED ev
        /\ LET setup == IF opens THEN Decode(layout') ELSE <<>>
           IN /\ W!Layout(setup, HasPassive)
              /\ trace' = IF FirstVisible THEN trace \o StrictCallbacks(setup) ELSE trace
  /\ I!Layout /\ F!Finish
  /\ turn' = IF HasPassive THEN "passive" ELSE "paint"
  /\ UNCHANGED <<dev, strict, draft, visible, replayLog>>

Passive ==
  /\ turn = "passive"
  /\ E!Passive
  /\ I!Flush /\ W!Passive(Decode(passives'))
  /\ trace' = IF FirstVisible THEN trace \o StrictCallbacks(Decode(passives')) ELSE trace
  /\ turn' = IF NeedsReplay THEN "replay" ELSE "paint"
  /\ UNCHANGED <<dev, strict, draft, visible, replayLog, fv>>

Replay ==
  /\ turn = "replay"
  /\ replayLog' = <<<<"cleanup", 1>>, <<"cleanup", 2>>, <<"setup", 1>>, <<"setup", 2>>>>
  /\ trace' = IF FirstVisible THEN trace \o replayLog' ELSE trace
  /\ turn' = "paint"
  /\ UNCHANGED <<dev, strict, draft, visible, cv, wv, fv, ev>>

Paint ==
  /\ turn = "paint" /\ W!Paint
  /\ turn' = "ready"
  /\ UNCHANGED <<dev, strict, draft, visible, trace, replayLog, cv, fv, ev>>

Next == Place \/ Rearm \/ (\E path \in Modes : Begin(path)) \/ Mutate \/ Layout \/ Passive \/ Replay \/ Paint
Spec == Init /\ [][Next]_vars

\* @ref LLP 0469#b1
EffectSegments ==
  /\ E!MountRunsSetup /\ E!UnmountRunsCleanup /\ E!CleanupThenSetup /\ E!PassiveNotInLayout
  /\ installed[1] = (IF turn = "layout" THEN shown /\ draft.before ELSE shown)
  /\ installed[2] = (IF turn \in {"layout", "passive"} THEN draft.before ELSE shown)
  /\ (turn = "paint" =>
        LET edge == draft.before # shown
            l == IF edge THEN ActivityCallbacks(Decode(layout)) ELSE <<>>
            p == IF edge THEN ActivityCallbacks(Decode(passives)) ELSE <<>>
        IN /\ A!Effects(draft.before, modes, l, p)
           /\ (edge => /\ cause = (IF shown THEN "mount" ELSE "unmount")
                       /\ eStage = (IF shown THEN "settled" ELSE "gone")))

\* @ref LLP 0469#b2
RefRetention ==
  /\ LET attachable == A!Visible(modes)
     IN /\ target = (IF attachable THEN "host" ELSE "clear")
        /\ held = (IF attachable /\ (turn # "layout" \/ draft.before) THEN "host" ELSE "clear")
  /\ refWindow = (IF turn = "layout" THEN "await-layout" ELSE "settled")
  /\ (commits > 0 => tree = <<1>>)

\* @ref LLP 0469#b3
VisibilityDebt ==
  /\ I!FinishedOnlyAfterLayout
  /\ phase = (CASE turn = "mutate" -> "before-mutation"
                 [] turn = "layout" -> "mutation"
                 [] OTHER -> "idle")
  /\ commits = screen.id + (IF turn = "mutate" THEN 1 ELSE 0)
  /\ layouts = commits - (IF turn \in {"mutate", "layout"} THEN 1 ELSE 0)
  /\ passive = (draft.before # draft.show)
  /\ owed = (IF turn \in {"mutate", "layout", "passive"} /\ draft.before # draft.show THEN 1 ELSE 0)
  /\ (turn \in {"layout", "passive", "replay", "paint"} => A!Display(modes, shown))

\* @ref LLP 0469#b4
OrdinaryCommit ==
  /\ (turn = "ready" => painted = screen.id)
  /\ (screen.id > 0 /\ turn # "mutate" =>
        /\ screen.values = <<value>>
        /\ A!Retain(draft.prior, <<1>>, value)
        /\ A!Lifetime("child", "child", 1, tree[1], {}))
  /\ (turn \in {"layout", "passive", "replay", "paint"} =>
      LET edge == A!Lifecycle(draft.before, A!Visible(modes))
          clean == IF edge = <<"cleanup">> THEN <<W!Event(1, 1, "layout-clean")>> ELSE <<>>
          setup == IF edge = <<"setup">> THEN <<W!Event(1, 1, "layout-setup")>> ELSE <<>>
          pass == IF edge = <<"cleanup">> THEN <<W!Event(1, 2, "passive-clean")>>
                  ELSE IF edge = <<"setup">> THEN <<W!Event(1, 2, "passive-setup")>> ELSE <<>>
      IN /\ events = clean \o (IF turn = "layout" THEN <<>> ELSE setup)
                          \o (IF turn \in {"replay", "paint"} THEN pass ELSE <<>>)
         /\ painted = screen.id - 1
         /\ window = (CASE turn = "layout" -> "layout"
                          [] turn = "passive" -> "passive"
                          [] OTHER -> "idle"))

\* @ref LLP 0469#b5
ReplaySeparated ==
  /\ (~FirstVisible => trace = <<>>)
  /\ (turn \in {"paint", "ready"} /\ commits > 0 =>
      LET activated == ~draft.before /\ A!Visible(modes)
          l == StrictCallbacks(SelectSeq(events, LAMBDA e: e.kind = "layout-setup"))
          p == StrictCallbacks(SelectSeq(events, LAMBDA e: e.kind = "passive-setup"))
      IN replayLog = (IF dev /\ strict /\ activated THEN K!Cleanup(l) \o K!Cleanup(p) \o l \o p ELSE <<>>))
  /\ (FirstVisible /\ turn \in {"paint", "ready"} =>
      LET l == SelectSeq(events, LAMBDA e: e.kind = "layout-setup")
          p == SelectSeq(events, LAMBDA e: e.kind = "passive-setup")
          event == K!Event(dev, strict, "mount", value, StrictCallbacks(l),
                           StrictCallbacks(p), trace, K!NoWindow)
      IN /\ K!Allows(event)
         /\ W!Kinds(events, {"layout-setup", "passive-setup"})
         /\ A!Effects(draft.before, modes, ActivityCallbacks(l), ActivityCallbacks(p)))

\* @ref LLP 0469#b6
VisibilityTurnEnabled ==
  /\ commits <= Limit
  /\ IF turn = "ready"
     THEN CASE commits = Limit -> ~ENABLED <<Next>>_vars
            [] eStage = "gone" -> ENABLED (Rearm /\ Next /\ ~placed' /\ eStage' = "open")
            [] ~placed -> ENABLED (Place /\ Next /\ placed')
            [] OTHER -> \A path \in [1..Depth -> {"visible", "hidden"}] :
                          ENABLED (Begin(path) /\ Next /\ draft'.path = path /\ commits' = commits + 1)
     ELSE ENABLED (Next /\ turn' # turn)

VisibilityRank ==
  8 * commits + CASE turn = "mutate" -> 0
                  [] turn = "layout" -> 1
                  [] turn = "passive" -> 2
                  [] turn = "replay" -> 3
                  [] turn = "paint" -> 4
                  [] eStage = "gone" -> 5
                  [] ~placed -> 6
                  [] OTHER -> 7

\* @ref LLP 0469#b6
VisibilityProgress ==
  [][ /\ UNCHANGED <<dev, strict>>
      /\ VisibilityRank' > VisibilityRank
      /\ IF commits' # commits
         THEN /\ turn = "ready" /\ turn' = "mutate" /\ commits' = commits + 1
              /\ draft'.path \in Modes /\ draft'.before = shown /\ draft'.prior = value
              /\ draft'.show = A!Visible(draft'.path) /\ draft'.next = value + 1
         ELSE UNCHANGED draft
      /\ IF turn = "mutate" THEN modes' = draft.path ELSE UNCHANGED modes
    ]_vars
====
