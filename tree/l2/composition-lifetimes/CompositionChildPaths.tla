---- MODULE CompositionChildPaths ----
EXTENDS Naturals, Sequences, FiniteSets
CONSTANT Cases

VARIABLES scenario, step, offered, normalized, accepted, modes, nextFresh, oldRetired,
          childEvent
VARIABLES requests, visible, attached, phase, callbacks, painted, retired
vars == <<scenario, step, offered, normalized, accepted, modes, nextFresh, oldRetired,
          childEvent, requests, visible, attached, phase, callbacks, painted, retired>>

Encode(value) ==
  CASE value = "" -> "empty"
    [] value = "-" -> "dash"
    [] value = "1" -> "one"
LOCAL D == INSTANCE CompositionPathAdapter WITH Encode <- Encode
LOCAL H == INSTANCE LifetimeEnvironment
LOCAL B == INSTANCE CompositionLifetimeAdapter
LOCAL C == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {},
                                                MaxChildren <- 0, observation <- childEvent
LOCAL A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0,
                                         Changes <- {}, observation <- childEvent
LOCAL R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

Activity == D!Element("activity", H!NoKey)
Unkeyed == D!Element("row", H!NoKey)
EmptyKey == D!Element("row", H!Key(""))
DashKey == D!Element("row", H!Key("-"))
OneKey == D!Element("row", H!Key("1"))
LOCAL Text == INSTANCE TLC
ExplicitEmpty == Text!ToString("empty")
ExplicitDash == Text!ToString("dash")
ExplicitOne == Text!ToString("one")
Index0 == Text!ToString(0)
Index1 == Text!ToString(1)

Inputs ==
  [open |-> D!Array(<<Activity, D!Hole>>),
   hidden |-> D!Array(<<Activity, D!Hole>>),
   shifted |-> D!Array(<<D!Hole, Activity>>),
   tags |-> D!Array(<<EmptyKey, Unkeyed, DashKey, OneKey>>),
   reorder |-> D!Array(<<OneKey, Unkeyed, EmptyKey, DashKey>>),
   empty |-> D!Array(<<>>),
   repeated |-> D!Array(<<D!Array(<<EmptyKey, EmptyKey>>)>>),
   nested |-> D!Array(<<D!Array(<<EmptyKey>>), D!Array(<<EmptyKey>>)>>),
   deep |-> D!Array(<<D!Array(<<EmptyKey>>), D!Array(<<D!Array(<<D!Hole, EmptyKey>>)>>)>>)]

Expected ==
  [open |-> <<<<<<Index0>>, "activity">>>>,
   hidden |-> <<<<<<Index0>>, "activity">>>>,
   shifted |-> <<<<<<Index1>>, "activity">>>>,
   tags |-> <<<<<<ExplicitEmpty>>, "row">>, <<<<Index1>>, "row">>,
              <<<<ExplicitDash>>, "row">>, <<<<ExplicitOne>>, "row">>>>,
   reorder |-> <<<<<<ExplicitOne>>, "row">>, <<<<Index1>>, "row">>,
                 <<<<ExplicitEmpty>>, "row">>, <<<<ExplicitDash>>, "row">>>>,
   empty |-> <<>>,
   repeated |-> <<<<<<Index0, ExplicitEmpty>>, "row">>, <<<<Index0, ExplicitEmpty>>, "row">>>>,
   nested |-> <<<<<<Index0, ExplicitEmpty>>, "row">>, <<<<Index1, ExplicitEmpty>>, "row">>>>,
   deep |-> <<<<<<Index0, ExplicitEmpty>>, "row">>, <<<<Index1, Index0, ExplicitEmpty>>, "row">>>>]

Words ==
  [activity |-> <<"open", "hidden", "shifted", "open">>,
   tags |-> <<"tags", "reorder", "empty", "tags">>,
   collision |-> <<"nested", "repeated", "empty">>,
   deep |-> <<"nested", "deep", "nested">>]

Init ==
  /\ scenario = "none" /\ step = 0 /\ offered = "none"
  /\ normalized = <<>> /\ accepted = FALSE
  /\ modes = <<"visible">>
  /\ nextFresh = 1 /\ oldRetired = {}
  /\ C!Init /\ R!Init

Ready == phase = "settled" /\ Len(requests) = visible.id

Submit(name) ==
  /\ Ready /\ step < Len(Words[name])
  /\ scenario' = name /\ step' = step + 1
  /\ offered' = Words[name][step + 1]
  /\ LET ds == D!Normalize(Inputs[offered'])
         request == [children |-> ds, context |-> step']
     IN /\ normalized' = ds
        /\ accepted' = C!SiblingList(ds)
        /\ requests' = IF accepted' THEN Append(requests, request) ELSE requests
  /\ UNCHANGED <<modes, nextFresh, oldRetired, childEvent,
                 visible, attached, phase, callbacks, painted, retired>>

Publish ==
  /\ phase = "settled" /\ Len(requests) = visible.id + 1
  /\ LET receipt == Len(requests)
         request == requests[receipt]
         ds == request.children
         next == B!Install(visible.children, ds, nextFresh)
         e == B!Notice(visible.children, ds, next)
         frame == [id |-> visible.id + 1, applied |-> visible.applied \cup {receipt},
                   children |-> next, context |-> request.context,
                   contextReads |-> <<request.context, request.context>>, storeReads |-> <<0, 0>>]
     IN /\ childEvent' = e
        /\ visible' = frame
        /\ oldRetired' = retired /\ retired' = B!Retire(retired, e)
        /\ nextFresh' = nextFresh + Len(ds)
        /\ attached' = attached \cap R!Names(next)
        /\ modes' = IF Words[scenario][request.context] = "hidden" THEN <<"hidden">> ELSE <<"visible">>
  /\ phase' = "layout" /\ callbacks' = <<>>
  /\ UNCHANGED <<scenario, step, offered, normalized, accepted, requests, painted>>

Layout ==
  /\ R!Layout(<<>>, FALSE)
  /\ UNCHANGED <<scenario, step, offered, normalized, accepted, modes,
                 nextFresh, oldRetired, childEvent>>

Next ==
  (\E name \in (IF step = 0 THEN Cases ELSE {scenario}) : Submit(name)) \/ Publish \/ Layout

Spec == Init /\ [][Next]_vars

PathTurns ==
  IF phase = "layout" THEN ENABLED (Layout /\ Next /\ phase' = "settled")
  ELSE IF visible.id < Len(requests)
       THEN ENABLED (Publish /\ Next /\ visible'.id = visible.id + 1)
       ELSE \A name \in IF step = 0 THEN Cases ELSE {scenario} :
              step < Len(Words[name]) =>
                ENABLED (Submit(name) /\ Next /\ scenario' = name /\ step' = step + 1)

\* @ref LLP 0471#b1
PathNormalization ==
  /\ PathTurns
  /\ IF step = 0 THEN offered = "none" /\ scenario = "none"
     ELSE /\ scenario \in Cases /\ step \in DOMAIN Words[scenario]
          /\ offered = Words[scenario][step]
          /\ normalized = Expected[offered]
          /\ accepted = (offered # "repeated")
          /\ IF accepted THEN requests[Len(requests)] = [children |-> normalized, context |-> step]
             ELSE Len(requests) = visible.id

\* @ref LLP 0471#b2
ChildNotice ==
  /\ C!Allows(childEvent)
  /\ childEvent.visible = visible.children
  /\ childEvent.requested = R!LastRequest(visible.applied).children
  /\ C!Members(childEvent.began) \cap oldRetired = {}
  /\ retired = oldRetired \cup C!Members(childEvent.ended)

\* @ref LLP 0471#b2
ChildNoticeEdge ==
  [][ /\ IF step' # step
         THEN /\ step' = step + 1 /\ Ready /\ (step > 0 => scenario' = scenario)
              /\ UNCHANGED <<visible, modes, phase>>
         ELSE UNCHANGED <<offered, scenario, normalized, accepted, requests>>
      /\ IF visible'.id # visible.id
         THEN /\ oldRetired' = retired
              /\ B!NoticeAtPublication(visible.children, visible'.children, retired, retired', childEvent')
         ELSE UNCHANGED <<childEvent, retired, oldRetired, modes>>]_vars

IsActivity(row) == row[1][2] = "activity"
ActivityKey(row) == row[1][1]

\* @ref LLP 0471#b3
ActivityPath ==
  /\ (scenario = "activity" /\ visible.id > 0 =>
       modes = IF Words[scenario][visible.context] = "hidden" THEN <<"hidden">> ELSE <<"visible">>)
  /\ LET old == SelectSeq(childEvent.before, IsActivity)
         next == SelectSeq(childEvent.visible, IsActivity)
     IN IF Len(old) = 1 /\ Len(next) = 1
        THEN A!Lifetime(ActivityKey(old[1]), ActivityKey(next[1]), old[1][2], next[1][2], oldRetired)
        ELSE TRUE

\* @ref LLP 0471#b4
RootUsesRequest ==
  R!Behavior((requests' # requests /\ R!Request(requests'[Len(requests')]))
             \/ (/\ visible' # visible
                 /\ DOMAIN requests \ visible.applied = {Len(requests)}
                 /\ visible'.applied = DOMAIN requests
                 /\ R!Publication(visible', <<>>))
             \/ R!Layout(<<>>, FALSE))
====
