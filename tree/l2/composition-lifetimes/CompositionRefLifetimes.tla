---- MODULE CompositionRefLifetimes ----
EXTENDS Naturals, Sequences
CONSTANT Cases

VARIABLES scenario, step, childEvent, stateRetired, oldStateRetired, host, oldHost,
          hostRetired, shown, target, window, currentInstance, mode, held, owed, cell, oldCell
vars == <<scenario, step, childEvent, stateRetired, oldStateRetired, host, oldHost,
          hostRetired, shown, target, window, currentInstance, mode, held, owed, cell, oldCell>>

LOCAL H == INSTANCE LifetimeEnvironment
LOCAL B == INSTANCE CompositionLifetimeAdapter
LOCAL C == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {},
                                                MaxChildren <- 0, observation <- childEvent
LOCAL A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0,
                                         Changes <- {}, observation <- childEvent
MaxTurns == 6
LOCAL L == INSTANCE RefsContract WITH Instances <- {B!HostName(i) : i \in 1..MaxTurns},
                                      Handles <- {"handle"}, InitialHandle <- "handle"
LOCAL F == INSTANCE EffectsRefsContract WITH published <- target, refValue <- currentInstance

Initialize(arg) == arg + 10
Reduce(value, delta) == value + delta
LOCAL U == INSTANCE UseReducerContract WITH Initialize <- Initialize, Reduce <- Reduce

Turn(key, kind, show, replace, actions) ==
  [key |-> key, kind |-> kind, show |-> show, replace |-> replace, actions |-> actions]
Item(key, kind) == Turn(key, kind, TRUE, FALSE, <<>>)
Drop == Turn(H!NoKey, "absent", FALSE, FALSE, <<>>)
FirstKey == H!Key("")
SecondKey == H!Key("-")
Keep == Item(FirstKey, "state")
Edit == Turn(FirstKey, "state", TRUE, FALSE, <<2>>)
Hide == Turn(FirstKey, "state", FALSE, FALSE, <<>>)
SwapHost == Turn(FirstKey, "state", TRUE, TRUE, <<3, 4>>)
Words ==
  [activity |-> <<Keep, Edit, Hide, Keep, Item(SecondKey, "state"), Keep>>,
   ordinary |-> <<Keep, Edit, Item(FirstKey, "other"), Drop, Keep>>,
   replace |-> <<Keep, Edit, SwapHost, Drop, Keep>>]

Observation == Words[scenario][step]
Owner(rows) == IF rows = <<>> THEN 0 ELSE rows[1][2]
PreviousOwner == Owner(childEvent.before)
CurrentOwner == Owner(childEvent.visible)

NextHost(old, before, after, replace, birth) ==
  IF after = 0 THEN B!NoHost
  ELSE IF before # after \/ replace THEN B!HostName(birth) ELSE old

EmptyCell == [owner |-> 0, value |-> 0, calls |-> <<>>, renders |-> 0, frames |-> 0]
NextCell(old, owner, actions) ==
  CASE owner = 0 -> EmptyCell
    [] old.owner # owner ->
       [owner |-> owner, value |-> Initialize(1), calls |-> <<1>>, renders |-> 0, frames |-> 0]
    [] actions = <<>> -> [old EXCEPT !.calls = <<>>, !.renders = 0, !.frames = 0]
    [] OTHER ->
       [owner |-> owner, value |-> U!Fold(old.value, actions),
        calls |-> <<>>, renders |-> 1, frames |-> 1]

Init ==
  /\ scenario = "none" /\ step = 0 /\ C!Init
  /\ stateRetired = {} /\ oldStateRetired = {}
  /\ oldHost = B!NoHost /\ host = B!NoHost /\ hostRetired = {}
  /\ shown = FALSE /\ cell = EmptyCell /\ oldCell = EmptyCell
  /\ F!Init /\ L!Init

Publish(name) ==
  /\ window = "settled" /\ step < Len(Words[name])
  /\ LET turn == Words[name][step + 1]
         ds == IF turn.kind = "absent" THEN <<>> ELSE <<<<turn.key, turn.kind>>>>
         before == childEvent.visible
         next == B!Install(before, ds, step + 1)
         owner == Owner(next)
         notice == B!Notice(before, ds, next)
         newHost == NextHost(host, CurrentOwner, owner, turn.replace, step + 1)
     IN /\ scenario' = name /\ step' = step + 1
        /\ childEvent' = notice
        /\ oldStateRetired' = stateRetired
        /\ stateRetired' = B!Retire(stateRetired, notice)
        /\ host' = newHost /\ oldHost' = host
        /\ hostRetired' = IF host # B!NoHost /\ host # newHost
                          THEN hostRetired \cup {host} ELSE hostRetired
        /\ shown' = turn.show
        /\ target' = B!SelectedHost(newHost, turn.show)
        /\ oldCell' = cell
        /\ cell' = NextCell(cell, owner, turn.actions)
        /\ IF currentInstance # B!NoHost /\ target' # target THEN L!Detach ELSE UNCHANGED <<currentInstance, mode, held, owed>>
  /\ window' = "await-layout"

Finish ==
  /\ window = "await-layout"
  /\ IF target # B!NoHost /\ currentInstance = B!NoHost
     THEN L!Attach(target, "object") ELSE UNCHANGED <<currentInstance, mode, held, owed>>
  /\ window' = "settled"
  /\ UNCHANGED <<scenario, step, childEvent, stateRetired, oldStateRetired, host, oldHost,
                 hostRetired, shown, target, cell, oldCell>>

Next ==
  (\E name \in (IF step = 0 THEN Cases ELSE {scenario}) : Publish(name)) \/ Finish

Spec == Init /\ [][Next]_vars

\* @ref LLP 0471#b5
ActivityRef ==
  IF scenario # "activity" THEN TRUE
  ELSE /\ shown = A!Visible(<<IF Observation.show THEN "visible" ELSE "hidden">>)
       /\ IF PreviousOwner = 0 THEN TRUE
          ELSE /\ A!Lifetime(childEvent.before[1][1][1], childEvent.visible[1][1][1],
                            PreviousOwner, CurrentOwner, oldStateRetired)
               /\ (PreviousOwner = CurrentOwner => host = oldHost /\ host # B!NoHost)
       /\ IF ~shown THEN target = B!NoHost /\ held = B!NoHost
          ELSE target = host /\ (window = "settled" => held = host)

HostTurns ==
  IF window = "await-layout"
  THEN ENABLED (Finish /\ Next /\ window' = "settled")
  ELSE \A name \in IF step = 0 THEN Cases ELSE {scenario} :
         step < Len(Words[name]) =>
           ENABLED (Publish(name) /\ Next /\ scenario' = name /\ step' = step + 1)

\* @ref LLP 0471#b6 @invariant INV-REFS
ChildHostBinding ==
  /\ HostTurns
  /\ C!Allows(childEvent)
  /\ IF step = 0 THEN scenario = "none"
     ELSE /\ scenario \in Cases /\ step \in DOMAIN Words[scenario]
          /\ shown = Observation.show
          /\ childEvent.requested = IF Observation.kind = "absent" THEN <<>>
                                    ELSE <<<<Observation.key, Observation.kind>>>>
  /\ C!Members(childEvent.began) \cap oldStateRetired = {}
  /\ stateRetired = B!Retire(oldStateRetired, childEvent)
  /\ host \notin hostRetired
  /\ (CurrentOwner = 0) = (host = B!NoHost)
  /\ IF CurrentOwner = 0 THEN TRUE
     ELSE IF PreviousOwner # CurrentOwner \/ Observation.replace THEN host = B!HostName(step)
          ELSE host = oldHost
  /\ IF step = 0 THEN target = B!NoHost
     ELSE target = (IF Observation.show THEN host ELSE B!NoHost)
  /\ L!Paired /\ L!UpdateReplacesRef
  /\ (currentInstance # B!NoHost => held = host)
  /\ (window = "settled" => currentInstance = target)

\* @ref LLP 0471#b6
HostNoticeEdge ==
  [][IF step' # step
     THEN /\ step' = step + 1 /\ (step > 0 => scenario' = scenario)
          /\ oldHost' = host
          /\ hostRetired' = hostRetired \cup ({host} \ {B!NoHost, host'})
          /\ oldStateRetired' = stateRetired
          /\ B!NoticeAtPublication(childEvent.visible, childEvent'.visible,
                                   stateRetired, stateRetired', childEvent')
     ELSE UNCHANGED <<childEvent, stateRetired, oldStateRetired, scenario,
                      shown, host, oldHost, hostRetired, target>>]_vars

\* @ref LLP 0471#b7
EffectsRefWindow ==
  F!Init /\ [][IF step' # step THEN F!Publish(target') ELSE F!Finish]_vars

\* @ref LLP 0471#b8
ReducerRef ==
  /\ cell.owner = CurrentOwner
  /\ IF CurrentOwner = 0 THEN cell = EmptyCell
     ELSE IF CurrentOwner # PreviousOwner
          THEN /\ U!Mount(1, TRUE, cell.calls, cell.value)
               /\ cell.renders = 0 /\ cell.frames = 0
     ELSE /\ cell.calls = <<>>
          /\ IF Observation.actions = <<>>
             THEN cell.value = oldCell.value /\ cell.renders = 0 /\ cell.frames = 0
             ELSE U!Dispatch("event", oldCell.value, Observation.actions,
                             cell.value, cell.renders, cell.frames)

\* @ref LLP 0471#b8
ReducerCaptureEdge ==
  [][IF step' # step THEN oldCell' = cell ELSE UNCHANGED <<oldCell, cell>>]_vars
====
