---- MODULE ErrorBoundariesReconcilerComposition ----
\* @ref LLP 0023#b6
\* Composes ErrorBoundariesContract upward with RenderCommitContract (L1) and
\* ReconcilerContract (L2). Commit faults use the same search in CommitErrors.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxDepth, MaxEpisodes, Values
ASSUME MaxDepth \in Nat \ {0} /\ MaxEpisodes \in Nat \ {0} /\ Values # {}

VARIABLES stage, path, start, target, retry, retried, view, report,
          pendingKind, pendingView, pendingReport, pendingFresh, pendingPrevView, pendingVal,
          tokenGen, episodes, ebObs
VARIABLES screen, ticket, window, events, painted
VARIABLES requests, visible, attached, phase, callbacks, retired

EB == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}, observation <- ebObs
C == INSTANCE RenderCommitContract
RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0

rv == <<screen, ticket, window, events, painted>>
rcv == <<requests, visible, attached, phase, callbacks, painted, retired>>
ev == <<stage, path, start, target, retry, retried, view, report,
        pendingKind, pendingView, pendingReport, pendingFresh, pendingPrevView, pendingVal,
        tokenGen, episodes, ebObs>>
vars == <<ev, screen, ticket, window, events, painted,
          requests, visible, attached, phase, callbacks, retired>>

Paths == UNION {[1..n -> {"plain", "handles", "throws"}] : n \in 1..MaxDepth}
Select ==
  EB!Handler([i \in DOMAIN path |-> IF i >= start /\ path[i] # "plain" THEN "handles" ELSE "plain"])

DescOf(v) == IF v[1] = "empty" THEN <<>> ELSE <<v>>
FrameChildren(cur, v, gen) ==
  IF v[1] = "empty" THEN <<>>
  ELSE IF cur # <<>> /\ cur[1][1] = v THEN cur
  ELSE <<<<v, gen>>>>

NeedsFreshToken(cur, v) == v[1] # "empty" /\ ~(cur # <<>> /\ cur[1][1] = v)
NextTokenGen(cur, v, gen) == IF NeedsFreshToken(cur, v) THEN gen + 1 ELSE gen

MutClean(cur, v) ==
  IF cur # <<>> /\ (v[1] = "empty" \/ cur[1][1] # v) THEN <<C!Event(1, 1, "layout-clean")>> ELSE <<>>
LaySetup(cur, v) ==
  IF v[1] # "empty" /\ (cur = <<>> \/ cur[1][1] # v) THEN <<C!Event(1, 1, "layout-setup")>> ELSE <<>>
PasLog(cur, v) ==
  (IF cur # <<>> /\ (v[1] = "empty" \/ cur[1][1] # v) THEN <<C!Event(1, 1, "passive-clean")>> ELSE <<>>)
  \o (IF v[1] # "empty" /\ (cur = <<>> \/ cur[1][1] # v) THEN <<C!Event(1, 1, "passive-setup")>> ELSE <<>>)

Init ==
  /\ stage = "idle"
  /\ path = <<>>
  /\ start = 1
  /\ target = 0
  /\ retry = FALSE
  /\ retried = FALSE
  /\ view = <<"empty", 0>>
  /\ report = <<>>
  /\ pendingKind = "none"
  /\ pendingView = <<"empty", 0>>
  /\ pendingReport = <<>>
  /\ pendingFresh = FALSE
  /\ pendingPrevView = <<"empty", 0>>
  /\ pendingVal = 0
  /\ tokenGen = 1
  /\ episodes = 0
  /\ ebObs = EB!Event("fault", <<<<>>, <<<<"empty", 0>>>>, <<"uncaught", 0>>>>)
  /\ C!Init
  /\ RC!Init

BeginFault(p, canRetry) ==
  /\ stage = "idle" /\ window = "idle" /\ phase = "settled" /\ episodes < MaxEpisodes
  /\ p \in Paths /\ canRetry \in BOOLEAN
  /\ stage' = "capturing"
  /\ path' = p
  /\ start' = 1
  /\ target' = 0
  /\ retry' = canRetry
  /\ retried' = FALSE
  /\ UNCHANGED <<view, report, pendingKind, pendingView, pendingReport, pendingFresh,
                 pendingPrevView, pendingVal, tokenGen, episodes, ebObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

Capture ==
  /\ stage = "capturing"
  /\ stage' = "captured"
  /\ target' = Select
  /\ UNCHANGED <<path, start, retry, retried, view, report, pendingKind, pendingView,
                 pendingReport, pendingFresh, pendingPrevView, pendingVal, tokenGen, episodes, ebObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

FinishCapture ==
  /\ stage = "captured"
  /\ IF target # 0 /\ path[target] = "throws"
     THEN /\ stage' = "capturing" /\ start' = target + 1
     ELSE /\ stage' = "failed" /\ UNCHANGED start
  /\ UNCHANGED <<path, target, retry, retried, view, report, pendingKind, pendingView,
                 pendingReport, pendingFresh, pendingPrevView, pendingVal, tokenGen, episodes, ebObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

Retry(fails) ==
  /\ stage = "failed" /\ retry /\ ~retried
  /\ fails \in BOOLEAN
  /\ stage' = IF fails THEN "capturing" ELSE "recovered"
  /\ start' = 1
  /\ target' = 0
  /\ retried' = TRUE
  /\ UNCHANGED <<path, retry, view, report, pendingKind, pendingView, pendingReport,
                 pendingFresh, pendingPrevView, pendingVal, tokenGen, episodes, ebObs,
                 rv, requests, visible, attached, phase, callbacks, retired>>

BeginCommitFault ==
  /\ stage = "failed" /\ (~retry \/ retried)
  /\ window = "idle" /\ phase = "settled"
  /\ LET nextView == IF target = 0 THEN <<"empty", 0>> ELSE <<"fallback", target>>
         nextReport == IF target = 0 THEN <<"uncaught", 0>> ELSE <<"caught", target>>
         data == [kind |-> "fault", view |-> nextView, report |-> nextReport,
                  mutClean |-> MutClean(visible.children, nextView),
                  laySetup |-> LaySetup(visible.children, nextView),
                  pasLog |-> PasLog(visible.children, nextView)]
     IN /\ RC!Request([context |-> 0, children |-> DescOf(nextView)])
        /\ C!Begin([id |-> screen.id + 1, values |-> <<data>>])
        /\ pendingKind' = "fault"
        /\ pendingView' = nextView
        /\ pendingReport' = nextReport
        /\ stage' = "committing"
  /\ UNCHANGED <<path, start, target, retry, retried, view, report, pendingFresh,
                 pendingPrevView, pendingVal, tokenGen, episodes, ebObs>>

BeginCommitRecovery(v) ==
  /\ stage = "recovered"
  /\ window = "idle" /\ phase = "settled"
  /\ v \in Values
  /\ LET nextView == <<"child", v>>
         nextReport == <<"recoverable", 0>>
         data == [kind |-> "recovered", view |-> nextView, report |-> nextReport,
                  mutClean |-> MutClean(visible.children, nextView),
                  laySetup |-> LaySetup(visible.children, nextView),
                  pasLog |-> PasLog(visible.children, nextView)]
     IN /\ RC!Request([context |-> v, children |-> DescOf(nextView)])
        /\ C!Begin([id |-> screen.id + 1, values |-> <<data>>])
        /\ pendingKind' = "recovered"
        /\ pendingView' = nextView
        /\ pendingReport' = nextReport
        /\ pendingVal' = v
        /\ stage' = "committing"
  /\ UNCHANGED <<path, start, target, retry, retried, view, report, pendingFresh,
                 pendingPrevView, tokenGen, episodes, ebObs>>

BeginReset(fresh, v) ==
  /\ stage = "idle" /\ window = "idle" /\ phase = "settled"
  /\ view[1] = "fallback" /\ episodes < MaxEpisodes
  /\ fresh \in BOOLEAN /\ v \in Values
  /\ LET nextView == IF fresh THEN <<"child", v>> ELSE view
         ctx == IF fresh THEN v ELSE 0
         data == [kind |-> "reset", view |-> nextView, report |-> <<>>,
                  mutClean |-> MutClean(visible.children, nextView),
                  laySetup |-> LaySetup(visible.children, nextView),
                  pasLog |-> PasLog(visible.children, nextView)]
     IN /\ RC!Request([context |-> ctx, children |-> DescOf(nextView)])
        /\ C!Begin([id |-> screen.id + 1, values |-> <<data>>])
        /\ pendingKind' = "reset"
        /\ pendingView' = nextView
        /\ pendingReport' = <<>>
        /\ pendingFresh' = fresh
        /\ pendingPrevView' = view
        /\ pendingVal' = v
        /\ stage' = "committing"
  /\ UNCHANGED <<path, start, target, retry, retried, view, report, tokenGen, episodes, ebObs>>

Publish ==
  /\ stage = "committing" /\ window = "mutation" /\ phase = "settled"
  /\ LET d == ticket.values[1]
         ctx == IF d.kind = "recovered" \/ (d.kind = "reset" /\ pendingFresh) THEN pendingVal ELSE 0
         nextChildren == FrameChildren(visible.children, d.view, tokenGen)
         frame == [id |-> visible.id + 1, applied |-> DOMAIN requests,
                   children |-> nextChildren, context |-> ctx,
                   contextReads |-> <<ctx, ctx>>, storeReads |-> <<0, 0>>]
         nextObs == CASE d.kind = "fault" -> EB!Event("fault", <<path, <<d.view>>, d.report>>)
                      [] d.kind = "recovered" -> EB!Event("recovered", <<pendingVal, <<d.view>>, d.report>>)
                      [] OTHER -> EB!Event("reset", <<pendingFresh, pendingPrevView, pendingVal, d.view, d.report>>)
     IN /\ C!Mutation(d.mutClean)
        /\ RC!Publication(frame, d.mutClean)
        /\ view' = d.view
        /\ report' = d.report
        /\ tokenGen' = NextTokenGen(visible.children, d.view, tokenGen)
        /\ ebObs' = nextObs
        /\ stage' = "idle"
        /\ episodes' = episodes + 1
  /\ UNCHANGED <<path, start, target, retry, retried, pendingKind, pendingView,
                 pendingReport, pendingFresh, pendingPrevView, pendingVal>>

Layout ==
  /\ window = "layout" /\ phase = "layout"
  /\ LET d == screen.values[1]
         owes == d.pasLog # <<>>
     IN /\ C!Layout(d.laySetup, owes)
        /\ RC!Layout(d.laySetup, owes)
  /\ UNCHANGED ev

Passive ==
  /\ window = "passive" /\ phase = "passive"
  /\ LET d == screen.values[1]
     IN /\ C!Passive(d.pasLog)
        /\ RC!Passive(d.pasLog)
  /\ UNCHANGED ev

Paint ==
  /\ C!Paint /\ RC!Paint
  /\ UNCHANGED ev

Next ==
  \/ \E p \in Paths, r \in BOOLEAN : BeginFault(p, r)
  \/ Capture \/ FinishCapture
  \/ \E f \in BOOLEAN : Retry(f)
  \/ BeginCommitFault
  \/ \E v \in Values : BeginCommitRecovery(v)
  \/ \E fresh \in BOOLEAN, v \in Values : BeginReset(fresh, v)
  \/ Publish \/ Layout \/ Passive \/ Paint

Spec == Init /\ [][Next]_vars

\* @ref LLP 0023#b6
PublicationEnabled ==
  /\ (stage = "idle" /\ window = "idle" /\ episodes < MaxEpisodes =>
       \A p \in Paths, r \in BOOLEAN : ENABLED (BeginFault(p, r) /\ Next /\ stage' = "capturing" /\ path' = p /\ retry' = r))
  /\ (stage = "capturing" => ENABLED (Capture /\ Next /\ stage' = "captured"))
  /\ (stage = "captured" => ENABLED (FinishCapture /\ Next /\ stage' \in {"capturing", "failed"}))
  /\ (stage = "failed" /\ retry /\ ~retried => \A fails \in BOOLEAN : ENABLED (Retry(fails) /\ Next /\ retried' /\ stage' = (IF fails THEN "capturing" ELSE "recovered")))
  /\ (stage = "failed" /\ (~retry \/ retried) => ENABLED (Next /\ window' = "mutation"))
  /\ (stage = "recovered" => \A v \in Values : ENABLED (BeginCommitRecovery(v) /\ Next /\ window' = "mutation" /\ pendingVal' = v))
  /\ (stage = "idle" /\ window = "idle" /\ view[1] = "fallback" /\ episodes < MaxEpisodes =>
       \A fresh \in BOOLEAN, v \in Values : ENABLED (BeginReset(fresh, v) /\ Next /\ window' = "mutation" /\ pendingFresh' = fresh /\ pendingVal' = v))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' \in {"idle", "passive"}))
  /\ (window = "passive" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0023#b6
ErrorBoundaryContractAgrees == EB!Allows(ebObs)

\* @ref LLP 0023#b6
BoundaryPublicationAgrees ==
  [][ LET completes == stage = "committing" /\ stage' = "idle"
      IN IF completes \/ visible'.id # visible.id \/ screen'.id # screen.id
         THEN LET data == ticket.values[1]
              IN /\ completes
                 /\ screen' = ticket
                 /\ visible'.id = ticket.id
                 /\ visible'.id = visible.id + 1
                 /\ view' = data.view /\ report' = data.report
                 /\ [i \in DOMAIN visible'.children |-> visible'.children[i][1]] = DescOf(view')
                 /\ ebObs'.kind = data.kind
                 /\ IF data.kind = "reset"
                    THEN ebObs'.args[4] = view' /\ ebObs'.args[5] = report'
                    ELSE ebObs'.args[2] = <<view'>> /\ ebObs'.args[3] = report'
         ELSE UNCHANGED <<view, report, ebObs>> ]_vars

\* @ref LLP 0023#b6
RetryBeforeFailureCommit ==
  stage = "committing" /\ pendingKind = "fault" /\ retry => retried

\* @ref LLP 0023#b6
NoEarlyPublicationBeforeCommit ==
  [][(stage \in {"capturing", "captured", "failed", "recovered"} /\ stage' # "idle") =>
       UNCHANGED <<screen, visible, view, report>>]_vars

\* @ref LLP 0023#b6
ReplacementRetiresFailedSubtree ==
  [][(visible' # visible /\ visible.children # <<>> /\
      (visible'.children = <<>> \/ visible'.children[1][1] # visible.children[1][1])) =>
       visible.children[1][2] \in retired']_vars

\* @ref LLP 0023#b6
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
