---- MODULE CommitErrors ----
EXTENDS Integers, Sequences, ClassCommit
CONSTANT FaultSlots
VARIABLES state, taken, cut, input, turn, step, todo, log, trace, debt, sync, target, report,
          phase, commits, layouts, owed, passive, tree, finished,
          screen, ticket, window, events, painted,
          requests, visible, attached, rootPhase, callbacks, retired,
          published, held, refWindow

I == INSTANCE CommitPhaseContract WITH MaxTreeSize <- 1, NodeIds <- {1, 2, 3, 4}
W == INSTANCE RenderCommitContract
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0, phase <- rootPhase
F == INSTANCE EffectsRefsContract WITH refValue <- held, window <- refWindow
B == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}, observation <- 0
E == INSTANCE EffectsContract WITH MaxSlots <- 3, MaxDep <- 0,
     placed <- FALSE, mounted <- FALSE, stage <- "", cause <- "", kinds <- <<>>,
     deps <- <<>>, previous <- <<>>, installed <- <<>>, layout <- <<>>, passives <- <<>>
refs == <<published, held, refWindow>>
machine == <<phase, commits, layouts, owed, passive, tree, finished,
             screen, ticket, window, events, painted,
             requests, visible, attached, rootPhase, callbacks, retired, refs>>
vars == <<state, taken, cut, input, turn, step, todo, log, trace, debt, sync, target, report, machine>>

LiveRoutes == {"inner", "root"}
Routes == LiveRoutes \cup {"outer", "lost"}
Inputs ==
  {<<"update", r, 0, FALSE>> : r \in LiveRoutes}
  \cup {<<"unmount", r, 0, FALSE>> : r \in Routes}
  \cup {<<d, r, 1, FALSE>> : d \in {"detach", "null-detach"}, r \in Routes}
  \cup {<<s, r, i, m>> : s \in {"layout-setup", "passive-setup"},
                          r \in LiveRoutes, i \in FaultSlots, m \in BOOLEAN}
  \cup {<<s, r, i, FALSE>> : s \in {"layout-clean", "passive-clean"},
                             r \in Routes, i \in FaultSlots}
Site == input[1]
Route == input[2]
Slot == input[3]
MountFault == input[4]
Detach == IF Site = "null-detach" THEN "null-detach" ELSE "detach"
Deleting == Route \notin LiveRoutes \/ Site \in {"unmount", "detach", "null-detach"}
Path == CASE Route = "root" -> <<>>
          [] Route = "lost" -> <<"handles">>
          [] OTHER -> <<"handles", "handles">>
MountedPath(start) == [i \in DOMAIN Path |-> IF i < start THEN "plain" ELSE Path[i]]
FirstMounted == IF Route \in {"outer", "lost"} THEN 2 ELSE 1

\* 1 mount, 2 local state change, 3 faulting commit, 4 sync recovery, 5 fresh key.
EmptyDebt == [kind \in {"layout", "passive"} |-> <<0, 0, 0>>]
Init ==
  /\ state = <<>> /\ taken = FALSE /\ cut = 0 /\ input \in Inputs
  /\ turn = IF MountFault THEN 3 ELSE 1
  /\ step = "begin" /\ todo = <<>> /\ trace = <<>> /\ log = <<>>
  /\ debt = EmptyDebt /\ sync = FALSE /\ target = 0 /\ report = <<>>
  /\ I!Init /\ W!Init /\ R!Init /\ F!Init

Row(name, i, gen) == <<name, i, gen>>
Mark(name) == Row(name, 0, 0)
Value == IF state = <<>> THEN 0 ELSE IF turn = 2 THEN 7 ELSE state[1]
View ==
  CASE turn = 4 -> IF target = 0 THEN <<"empty", 0>> ELSE <<"fallback", target>>
    [] turn = 3 /\ Deleting -> <<"pending", 0>>
    [] OTHER -> <<"primary", Value>>
Primary == View[1] = "primary"
Token == CASE Primary -> IF turn = 5 THEN 4 ELSE 1
           [] turn = 3 -> 2
           [] OTHER -> 3
Nodes == IF View[1] = "empty" THEN <<>> ELSE <<Token>>
Ref == IF Primary THEN (IF turn = 5 THEN "new" ELSE "old") ELSE "clear"
Generation == IF turn = 5 THEN 3 ELSE IF turn = 3 THEN 2 ELSE 1
RefId(ref) == CASE ref = "clear" -> 0 [] ref = "old" -> 1 [] OTHER -> 2
Snapshot(v, ref) == Row(v[1], v[2], RefId(ref))
Before == published # "clear"
Removing == WillUnmount(Before, Primary)
Replacing == turn = 3 /\ Before /\ Primary
Install == Primary /\ turn # 2
Setup(name) == name \in {"layout-setup", "passive-setup"}
Cleanup(name) == name \in {"layout-clean", "passive-clean"}
Kind(name) == IF name \in {"layout-setup", "layout-clean"} THEN "layout" ELSE "passive"

List(name) ==
  LET old == debt[Kind(name)]
      slots == E!CallbackSlots(old, Setup(name))
  IN [j \in DOMAIN slots |-> Row(name, slots[j], IF Setup(name) THEN Generation ELSE old[slots[j]])]
MutationWork ==
  (IF Removing THEN <<Mark("unmount")>> ELSE <<>>)
  \o (IF Removing \/ Replacing THEN List("layout-clean") ELSE <<>>)
  \o (IF Removing THEN <<Row(Detach, RefId(held), 0)>> ELSE <<>>)
LayoutWork ==
  (IF Primary /\ ~Before THEN <<Row("attach", RefId(Ref), 0)>> ELSE <<>>)
  \o (IF Install THEN List("layout-setup") ELSE <<>>)
  \o (IF DidUpdate(Before, Primary, turn = 3) THEN <<Mark("update")>> ELSE <<>>)
  \o (IF Install THEN <<Row("sibling-layout", 0, Generation)>> ELSE <<>>)
  \o (IF turn # 4 THEN <<>> ELSE IF target = 0 THEN <<Mark("uncaught")>>
      ELSE <<Mark("caught"), Row("catch", target, 0)>>)
PassiveWork ==
  List("passive-clean") \o
  (IF Install THEN Append(List("passive-setup"), Row("sibling-passive", 0, Generation)) ELSE <<>>)

Begin ==
  /\ step = "begin" /\ (turn = 4 <=> sync)
  /\ I!Begin(Nodes, Install \/ Removing)
  /\ W!Begin([id |-> commits + 1, values |-> Nodes, view |-> View])
  /\ R!Request([children |-> IF Nodes = <<>> THEN <<>> ELSE <<<<View[1], "item">>>>, context |-> 0])
  /\ todo' = MutationWork /\ step' = "mutation" /\ sync' = FALSE
  /\ UNCHANGED <<state, taken, cut, input, turn, log, trace, debt, target, report, refs>>

TakeDestroy ==
  /\ todo # <<>> /\ ~taken /\ Cleanup(Head(todo)[1])
  /\ LET row == Head(todo) IN
       debt' = [debt EXCEPT ![Kind(row[1])] = E!ClearDestroy(@, row[2])]
  /\ taken' = TRUE
  /\ UNCHANGED <<state, cut, input, turn, step, todo, log, trace, sync, target, report, machine>>

Call ==
  /\ todo # <<>> /\ taken = Cleanup(Head(todo)[1])
  /\ taken' = FALSE
  /\ LET row == Head(todo)
         name == row[1]
         fails == turn = 3 /\ name = Site /\ row[2] = Slot
         effect == Setup(name) \/ Cleanup(name)
     IN /\ todo' = IF fails /\ Setup(name)
                   THEN SelectSeq(Tail(todo), LAMBDA other : other[1] # name)
                   ELSE Tail(todo)
        /\ debt' = IF Setup(name) THEN [debt EXCEPT ![Kind(name)] =
                       E!AfterSetup(@, row[2], row[3], fails)] ELSE debt
        /\ log' = IF effect THEN Append(log, W!Event(1, row[2], name)) ELSE log
        /\ trace' = Append(trace, row) \o (IF fails THEN <<Row("throw", row[2], row[3])>> ELSE <<>>)
        /\ sync' = (sync \/ fails)
        /\ target' = IF fails THEN B!Handler(MountedPath(FirstMounted)) ELSE target
        /\ report' = IF name \in {"caught", "uncaught"} THEN <<name, target>> ELSE report
  /\ UNCHANGED <<state, cut, input, turn, step, machine>>

Publish ==
  /\ step = "mutation" /\ todo = <<>>
  /\ I!Mutate /\ W!Mutation(log) /\ F!Publish(Ref)
  /\ R!Publication([id |-> ticket.id, applied |-> DOMAIN requests,
       children |-> IF tree = <<>> THEN <<>> ELSE <<<<<<ticket.view[1], "item">>, tree[1]>>>>,
       context |-> 0, contextReads |-> <<0, 0>>, storeReads |-> <<0, 0>>], log)
  /\ state' = IF ticket.view[1] = "primary" THEN <<ticket.view[2]>> ELSE <<>>
  /\ trace' = Append(trace, Snapshot(ticket.view, held'))
  /\ todo' = LayoutWork /\ log' = <<>> /\ step' = "layout"
  /\ UNCHANGED <<taken, cut, input, turn, debt, sync, target, report>>

Layout ==
  /\ step = "layout" /\ todo = <<>>
  /\ I!Layout /\ W!Layout(log, passive) /\ R!Layout(log, passive) /\ F!Finish
  /\ step' = IF passive THEN "passive" ELSE "finish"
  /\ todo' = IF passive THEN PassiveWork ELSE <<>>
  /\ log' = <<>>
  /\ UNCHANGED <<state, taken, cut, input, turn, trace, debt, sync, target, report>>

Flush ==
  /\ step = "passive" /\ todo = <<>>
  /\ I!Flush /\ W!Passive(log) /\ R!Passive(log)
  /\ step' = "finish" /\ log' = <<>>
  /\ UNCHANGED <<state, taken, cut, input, turn, todo, trace, debt, sync, target, report, refs>>

Finish ==
  /\ step = "finish"
  /\ trace' = IF turn >= 4 THEN trace \o <<Mark("settled"), Snapshot(screen.view, held)>> ELSE trace
  /\ step' = IF turn = 5 THEN "done" ELSE "begin"
  /\ turn' = turn + 1 /\ cut' = Len(trace')
  /\ UNCHANGED <<state, taken, input, todo, log, debt, sync, target, report, machine>>

Next == Begin \/ TakeDestroy \/ Call \/ Publish \/ Layout \/ Flush \/ Finish \/ (step = "done" /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars
FairSpec == Spec /\ WF_vars(Next)

\* @ref LLP 0477#b3 @source DERIVED
Completes == <>(step = "done")

\* The observer uses only the stimulus and the turn, never the outstanding work.
ExpectedTarget == CASE Route = "inner" -> 1 [] Route = "outer" -> 2 [] OTHER -> 0
ExpectedView == IF ExpectedTarget = 0 THEN <<"empty", 0>> ELSE <<"fallback", ExpectedTarget>>
ThisTurn == SubSeq(trace, cut + 1, Len(trace))
Throws == SelectSeq(trace, LAMBDA e : e[1] = "throw")

\* @ref LLP 0477#b1 @source DERIVED
Capture ==
  /\ Len(Throws) <= 1
  /\ (turn > 3 \/ (turn = 3 /\ step = "finish")) => Len(Throws) = 1
  /\ (Throws # <<>> => target = ExpectedTarget)
  /\ sync = (Throws # <<>> /\ (turn = 3 \/ (turn = 4 /\ step = "begin")))
  /\ (turn < 4 \/ (turn = 4 /\ step \in {"begin", "mutation"})) => report = <<>>
  /\ turn = 4 /\ step = "finish" =>
       B!Allows(B!Event("fault", <<MountedPath(FirstMounted), <<screen.view>>, report>>))

All(name, gen, n) == [i \in 1..n |-> Row(name, i, gen)]
Prefix(name) == IF Site = name THEN Slot - 1 ELSE 3
OldCalls(name) == IF MountFault THEN <<>> ELSE All(name, 1, 3)
NewCalls(name) ==
  IF Deleting THEN <<>> ELSE All(name, 2, IF Site = name THEN Slot ELSE 3)
Survivors(name, setup) == IF Deleting THEN <<>> ELSE All(name, 2, Prefix(setup))
ExpectedList(clean, setup) ==
  CASE turn = 1 -> All(setup, 1, 3)
    [] turn = 2 -> <<>>
    [] turn = 3 -> OldCalls(clean) \o NewCalls(setup)
    [] turn = 4 -> Survivors(clean, setup)
    [] OTHER -> All(setup, 3, 3)
ExpectedDebt(setup) ==
  [i \in 1..3 |-> CASE turn <= 2 -> 1
                    [] turn = 3 -> IF Deleting \/ i > Prefix(setup) THEN 0 ELSE 2
                    [] turn = 4 -> 0
                    [] OTHER -> 3]
ExpectedEffects == ExpectedList("layout-clean", "layout-setup") \o ExpectedList("passive-clean", "passive-setup")

\* @ref LLP 0477#b2 @source DERIVED
EffectAccounting ==
  /\ IF todo # <<>> /\ Cleanup(Head(todo)[1])
     THEN LET e == Head(todo) IN e[3] # 0 /\ debt[Kind(e[1])][e[2]] = (IF taken THEN 0 ELSE e[3])
     ELSE TRUE
  /\ step = "finish" =>
       /\ debt["layout"] = ExpectedDebt("layout-setup")
       /\ debt["passive"] = ExpectedDebt("passive-setup")
       /\ SelectSeq(ThisTurn, LAMBDA e : Cleanup(e[1]) \/ Setup(e[1])) = ExpectedEffects
       /\ events = [i \in DOMAIN ExpectedEffects |->
            W!Event(1, ExpectedEffects[i][2], ExpectedEffects[i][1])]

\* @ref LLP 0477#b2 @source DERIVED
ConsumeOnce ==
  [][IF todo # <<>> /\ Cleanup(Head(todo)[1])
     THEN LET e == Head(todo) IN
            /\ debt'[Kind(e[1])][e[2]] = 0
            /\ IF taken THEN ~taken' /\ todo' = Tail(todo)
               ELSE taken' /\ UNCHANGED <<trace, todo>>
     ELSE TRUE]_vars

Observed(name) == SelectSeq(ThisTurn, LAMBDA e : e[1] = name)
FaultWord ==
  LET unmount == IF Deleting THEN <<Mark("unmount")>> ELSE <<>>
      detach == IF Deleting THEN <<Row(Detach, 1, 0)>> ELSE <<>>
      pub == IF Deleting THEN Mark("pending")
             ELSE IF MountFault THEN Mark("primary") ELSE Row("primary", 7, 1)
      attach == IF MountFault THEN <<Row("attach", 1, 0)>> ELSE <<>>
      update == IF ~Deleting /\ ~MountFault THEN <<Mark("update")>> ELSE <<>>
      sibling(name) == IF Deleting THEN <<>> ELSE <<Row(name, 0, 2)>>
  IN unmount \o OldCalls("layout-clean") \o detach \o <<pub>> \o attach
     \o NewCalls("layout-setup") \o update \o sibling("sibling-layout")
     \o OldCalls("passive-clean") \o NewCalls("passive-setup") \o sibling("sibling-passive")

\* @ref LLP 0477#b3 @source DERIVED
CommitContinues ==
  /\ I!FinishedOnlyAfterLayout
  /\ window = CASE phase = "before-mutation" -> "mutation"
                [] phase = "mutation" -> "layout"
                [] owed = 1 -> "passive"
                [] OTHER -> "idle"
  /\ visible.id = screen.id /\ callbacks = events
  /\ step = "finish" =>
       /\ owed = 0 /\ finished /\ rootPhase = "settled"
       /\ turn = 3 =>
           /\ SelectSeq(ThisTurn, LAMBDA e : e[1] # "throw") = FaultWord
           /\ \E i \in 1..(Len(ThisTurn) - 1) :
                /\ ThisTurn[i][1] = Site /\ ThisTurn[i][2] = Slot
                /\ ThisTurn[i+1] = Row("throw", Slot, ThisTurn[i][3])

\* @ref LLP 0477#b4 @source DERIVED
Replacement ==
  /\ refWindow = IF window = "layout" THEN "await-layout" ELSE "settled"
  /\ step = "finish" =>
       /\ held = published
       /\ state = (IF screen.view[1] = "primary" THEN <<screen.view[2]>> ELSE <<>>)
       /\ R!Descriptions(visible.children) =
            (IF screen.view[1] = "empty" THEN <<>> ELSE <<<<screen.view[1], "item">>>>)
       /\ turn = 3 => IF Deleting THEN held = "clear" ELSE held = "old"
       /\ turn = 4 =>
            /\ screen.view = ExpectedView /\ held = "clear" /\ 1 \in retired
            /\ state = <<>>
            /\ ThisTurn =
                 (IF Deleting THEN <<>> ELSE <<Mark("unmount")>> \o Survivors("layout-clean", "layout-setup")
                   \o <<Row("detach", 1, 0)>>)
                 \o <<Snapshot(ExpectedView, "clear")>>
                 \o (IF ExpectedTarget = 0 THEN <<Mark("uncaught")>>
                     ELSE <<Mark("caught"), Row("catch", ExpectedTarget, 0)>>)
                 \o Survivors("passive-clean", "passive-setup")
       /\ turn = 5 =>
            /\ screen.view = <<"primary", 0>> /\ held = "new"
            /\ R!Names(visible.children) = {4} /\ 1 \in retired
            /\ Observed("attach") = <<Row("attach", 2, 0)>>
====
