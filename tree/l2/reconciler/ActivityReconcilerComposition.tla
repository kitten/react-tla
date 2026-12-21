---- MODULE ActivityReconcilerComposition ----
\* @ref LLP 0022#b7
\* Composes ActivityContract upward with RenderCommitContract (L1) and
\* ReconcilerContract (L2) without changing any existing model.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxDepth, MaxCommits, Changes
ASSUME MaxDepth \in Nat \ {0} /\ MaxCommits \in Nat \ {0} /\ Changes # {}

VARIABLES modes, shown, beforeShown, prevValue, value, outside, lastChanges,
          pendingModes, pendingChanges, hasPending, commits, obs
VARIABLES screen, ticket, window, events, painted
VARIABLES requests, visible, attached, phase, callbacks, retired

A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {},
                                    observation <- obs
C == INSTANCE RenderCommitContract
RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

rv == <<screen, ticket, window, events, painted>>
rcv == <<requests, visible, attached, phase, callbacks, painted, retired>>
av == <<modes, shown, beforeShown, prevValue, value, outside, lastChanges,
        pendingModes, pendingChanges, hasPending, commits, obs>>
vars == <<av, screen, ticket, window, events, painted,
          requests, visible, attached, phase, callbacks, retired>>

Paths == UNION {[1..n -> {"visible", "hidden"}] : n \in 1..MaxDepth}
ChildDesc == <<<<"activity-child", "item">>>>
ChildFrame == <<<< <<"activity-child", "item">>, 1 >>>>
KeepChild(isShown) == TRUE
TargetDesc(isShown) == IF KeepChild(isShown) THEN ChildDesc ELSE <<>>
TargetFrame(isShown) == IF KeepChild(isShown) THEN ChildFrame ELSE <<>>
ComputeShown(m) == A!Visible(m)
ComputeValue(val, ch, isShown) == A!Apply(val, ch)

LayoutKinds(before, m) == A!Lifecycle(before, A!Visible(m))
PassiveKinds(before, m) == A!Lifecycle(before, A!Visible(m))

MutLog(before, m) ==
  IF LayoutKinds(before, m) = <<"cleanup">> THEN <<C!Event(1, 1, "layout-clean")>> ELSE <<>>
LayLog(before, m) ==
  IF LayoutKinds(before, m) = <<"setup">> THEN <<C!Event(1, 1, "layout-setup")>> ELSE <<>>
PasLog(before, m) ==
  IF PassiveKinds(before, m) = <<"cleanup">> THEN <<C!Event(1, 1, "passive-clean")>>
  ELSE IF PassiveKinds(before, m) = <<"setup">> THEN <<C!Event(1, 1, "passive-setup")>>
  ELSE <<>>

Init ==
  /\ modes = <<"hidden">>
  /\ shown = FALSE
  /\ beforeShown = FALSE
  /\ prevValue = 0
  /\ value = 0
  /\ outside = 0
  /\ lastChanges = <<>>
  /\ pendingModes = <<"hidden">>
  /\ pendingChanges = <<>>
  /\ hasPending = FALSE
  /\ commits = 0
  /\ obs = A!Event("display", <<<<"hidden">>, FALSE>>)
  /\ C!Init
  /\ RC!Init

Submit(nextModes, delta) ==
  /\ window = "idle" /\ phase = "settled" /\ ~hasPending /\ commits < MaxCommits
  /\ nextModes \in Paths /\ delta \in Changes
  /\ LET nextShown == ComputeShown(nextModes)
         nextVal == ComputeValue(value, <<delta>>, nextShown)
     IN /\ RC!Request([context |-> nextVal, children |-> TargetDesc(nextShown)])
        /\ pendingModes' = nextModes
        /\ pendingChanges' = <<delta>>
        /\ hasPending' = TRUE
  /\ UNCHANGED <<modes, shown, beforeShown, prevValue, value, outside, lastChanges,
                 commits, obs, rv>>

BeginCommit ==
  /\ window = "idle" /\ phase = "settled" /\ hasPending
  /\ LET nextShown == ComputeShown(pendingModes)
         nextVal == ComputeValue(value, pendingChanges, nextShown)
         nextOutside == IF nextShown THEN nextVal ELSE outside
         data == [modes |-> pendingModes, beforeShown |-> shown, shown |-> nextShown,
                  prevValue |-> value, value |-> nextVal, outside |-> nextOutside,
                  changes |-> pendingChanges,
                  mutClean |-> MutLog(shown, pendingModes),
                  laySetup |-> LayLog(shown, pendingModes),
                  pasLog |-> PasLog(shown, pendingModes)]
     IN C!Begin([id |-> screen.id + 1, values |-> <<data>>])
  /\ UNCHANGED <<av, requests, visible, attached, phase, callbacks, retired>>

Publish ==
  /\ window = "mutation" /\ phase = "settled"
  /\ LET d == ticket.values[1]
         frame == [id |-> visible.id + 1, applied |-> DOMAIN requests,
                   children |-> TargetFrame(d.shown), context |-> d.value,
                   contextReads |-> <<d.value, d.value>>, storeReads |-> <<0, 0>>]
     IN /\ C!Mutation(d.mutClean)
        /\ RC!Publication(frame, d.mutClean)
        /\ modes' = d.modes
        /\ shown' = d.shown
        /\ beforeShown' = d.beforeShown
        /\ prevValue' = d.prevValue
        /\ value' = d.value
        /\ outside' = d.outside
        /\ lastChanges' = d.changes
        /\ pendingChanges' = <<>>
        /\ hasPending' = FALSE
        /\ commits' = commits + 1
        /\ obs' = A!Event("display", <<d.modes, d.shown>>)
  /\ UNCHANGED <<pendingModes>>

Layout ==
  /\ window = "layout" /\ phase = "layout"
  /\ LET d == screen.values[1]
         owes == d.pasLog # <<>>
     IN /\ C!Layout(d.laySetup, owes)
        /\ RC!Layout(d.laySetup, owes)
  /\ UNCHANGED av

Passive ==
  /\ window = "passive" /\ phase = "passive"
  /\ LET d == screen.values[1]
     IN /\ C!Passive(d.pasLog)
        /\ RC!Passive(d.pasLog)
  /\ UNCHANGED av

Paint ==
  /\ C!Paint /\ RC!Paint
  /\ UNCHANGED av

Next ==
  \/ \E m \in Paths, d \in Changes : Submit(m, d)
  \/ BeginCommit \/ Publish \/ Layout \/ Passive \/ Paint

Spec == Init /\ [][Next]_vars

CommittedLayoutKinds ==
  IF commits = 0 THEN <<>>
  ELSE LET d == screen.values[1]
       IN IF d.mutClean # <<>> THEN <<"cleanup">>
          ELSE IF d.laySetup # <<>> THEN <<"setup">>
          ELSE <<>>

CommittedPassiveKinds ==
  IF commits = 0 THEN <<>>
  ELSE LET d == screen.values[1]
       IN IF d.pasLog = <<>> THEN <<>>
          ELSE IF d.pasLog[1].kind = "passive-clean" THEN <<"cleanup">>
          ELSE <<"setup">>

\* @ref LLP 0022#b7
PublicationEnabled ==
  /\ (window = "idle" /\ phase = "settled" /\ ~hasPending /\ commits < MaxCommits =>
       \A m \in Paths, d \in Changes : ENABLED (Submit(m, d) /\ Next /\ hasPending' /\ pendingModes' = m /\ pendingChanges' = <<d>> /\ Len(requests') = Len(requests) + 1))
  /\ (window = "idle" /\ hasPending => ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' \in {"idle", "passive"}))
  /\ (window = "passive" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0022#b7
ActivityContractAgrees ==
  /\ A!Allows(obs)
  /\ commits > 0 =>
       /\ A!Allows(A!Event("display", <<modes, shown>>))
       /\ A!Allows(A!Event("effects", <<beforeShown, modes, CommittedLayoutKinds, CommittedPassiveKinds>>))
       /\ A!Allows(A!Event("state", <<prevValue, lastChanges, value>>))
       /\ (shown => A!Allows(A!Event("pair", <<outside, value>>)))

\* @ref LLP 0022#b7
IdentityRetainedAcrossVisibility ==
  /\ retired = {}
  /\ visible.id > 0 => visible.children = ChildFrame

\* @ref LLP 0022#b7
RefinesRenderCommitAndReconciler ==
  /\ C!Init /\ RC!Init
  /\ [][ /\ (C!Begin(ticket')
             \/ (window = "mutation" /\ C!Mutation(ticket.values[1].mutClean))
             \/ (window = "layout" /\ C!Layout(screen.values[1].laySetup, screen.values[1].pasLog # <<>>))
             \/ (window = "passive" /\ C!Passive(screen.values[1].pasLog))
             \/ C!Paint
             \/ UNCHANGED rv)
         /\ ((requests' # requests /\ RC!Request(requests'[Len(requests')]))
             \/ (visible' # visible /\ RC!Publication(visible', ticket.values[1].mutClean))
             \/ (phase = "layout" /\ RC!Layout(screen.values[1].laySetup, screen.values[1].pasLog # <<>>))
             \/ (phase = "passive" /\ RC!Passive(screen.values[1].pasLog))
             \/ RC!Paint
             \/ UNCHANGED rcv)
       ]_vars
====
