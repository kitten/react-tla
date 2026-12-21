---- MODULE StoreCut ----
EXTENDS Naturals, Sequences
CONSTANTS LastVersion, MaxCommits
VARIABLES step, version, samples, review, requests, screen, ticket, window, events, painted

vars == <<step, version, samples, review, requests, screen, ticket, window, events, painted>>
work == <<step, version, samples, review, requests>>
commit == <<screen, ticket, window, events, painted>>

Work == INSTANCE StoreWorkBoundary WITH listening <- FALSE
N == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- review
O == INSTANCE ExternalStoresContract WITH Snapshots <- {}, published <- screen
W == INSTANCE RenderCommitContract

RequestRow == [children |-> <<>>, context |-> 0]
Frame(batch) ==
  IF batch.id = 0
  THEN [id |-> 0, applied |-> {}, children |-> <<>>, context |-> 0,
        contextReads |-> <<>>, storeReads |-> <<>>]
  ELSE [id |-> batch.id, applied |-> {1}, children |-> <<>>, context |-> 0,
        contextReads |-> <<0, 0>>, storeReads |-> batch.values]
RootPhase == IF window \in {"idle", "mutation"} THEN "settled" ELSE window
R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0,
       visible <- Frame(screen), phase <- RootPhase, callbacks <- events,
       attached <- {}, retired <- {}

Init ==
  /\ W!Init /\ Work!Init(0) /\ N!Init
  /\ step = "request" /\ requests = <<>>

Submit ==
  /\ step = "request" /\ step' = "read"
  /\ requests' = Append(requests, RequestRow)
  /\ UNCHANGED <<version, samples, review, commit>>

Write ==
  /\ step \in {"read", "review", "seal"}
  /\ version < LastVersion
  /\ Work!Write(version + 1)
  /\ UNCHANGED <<step, review, requests, commit>>

Token == <<"v0", "v1", "v2">>[version + 1]
Getter(slot) == [i \in 1..2 |-> Token][slot]

Read ==
  /\ step = "read"
  /\ Work!Save(Getter(Len(samples) + 1), TRUE)
  /\ step' = IF Len(samples') = 2 THEN "review" ELSE "read"
  /\ UNCHANGED <<review, requests, commit>>

ReviewSet == {[before |-> samples[i].value, current |-> Getter(i)] :
              i \in {j \in DOMAIN samples : samples[j].registered}}

Review ==
  /\ step = "review" /\ step' = "seal"
  /\ review' = N!Reviewing(ReviewSet, \E i \in DOMAIN samples : samples[i].value # Token)
  /\ UNCHANGED <<version, samples, requests, commit>>

Batch(values) == [id |-> screen.id + 1, values |-> values]
Seal ==
  /\ step = "seal" /\ step' = "mutation"
  /\ LET retry == review.retry \/ (\E i \in DOMAIN samples : samples[i].value # Token)
         values == IF retry THEN <<Getter(1), Getter(2)>> ELSE Work!Values
     IN W!Begin(Batch(values))
  /\ UNCHANGED <<version, samples, review, requests>>

Publish ==
  /\ step = "mutation" /\ step' = "layout"
  /\ W!Mutation(<<>>)
  /\ UNCHANGED <<version, samples, review, requests>>

LayoutLog == <<W!Event(2, 1, "layout-setup"), W!Event(1, 1, "layout-setup")>>
PassiveLog == <<W!Event(1, 1, "passive-setup")>>

Layout ==
  /\ step = "layout" /\ step' = "passive"
  /\ W!Layout(LayoutLog, TRUE)
  /\ UNCHANGED <<version, samples, review, requests>>

Passive ==
  /\ step = "passive"
  /\ W!Passive(PassiveLog)
  /\ IF screen.id >= MaxCommits
     THEN step' = "done"
     ELSE step' = "read"
  /\ Work!Clear /\ review' = N!Idle
  /\ UNCHANGED requests

Paint ==
  /\ W!Paint
  /\ UNCHANGED work

Service == Submit \/ Read \/ Review \/ Seal \/ Publish \/ Layout \/ Passive
Next == Service \/ Write \/ Paint
Spec == Init /\ [][Next]_vars /\ WF_vars(Service) /\ WF_vars(Paint)

CutTurn ==
  CASE step = "request" -> step' = "read" /\ requests' = <<RequestRow>>
    [] step = "read" -> Len(samples') = Len(samples) + 1 /\
                         step' = (IF samples = <<>> THEN "read" ELSE "review")
    [] step = "review" -> step' = "seal"
    [] step = "seal" -> step' = "mutation" /\ window' = "mutation"
    [] step = "mutation" -> step' = "layout" /\ screen'.id = screen.id + 1
    [] step = "layout" -> step' = "passive" /\ window' = "passive"
    [] step = "passive" -> step' = (IF screen.id = MaxCommits THEN "done" ELSE "read")
                           /\ window' = "idle" /\ samples' = <<>>
    [] OTHER -> FALSE

\* @ref LLP 0463#b3
SampledAndReviewed == [][
  /\ (Write \/ Paint \/ CutTurn)
  /\ (version' # version =>
       /\ step \in {"read", "review", "seal"} /\ version < LastVersion
       /\ version' = version + 1
       /\ UNCHANGED <<step, samples, review, requests, commit>>)
  /\ IF step = "read" /\ Len(samples') = Len(samples) + 1
     THEN LET row == samples'[Len(samples')] IN
          /\ samples' = Append(samples, row)
          /\ row.registered /\ N!Reads(Token, row.value)
     ELSE IF step = "passive" /\ step' # step THEN samples' = <<>>
          ELSE UNCHANGED samples
  /\ IF step = "review" /\ step' = "seal"
     THEN /\ DOMAIN samples = 1..2
          /\ review'.kind = "review"
          /\ review'.samples = {[before |-> samples[i].value, current |-> Token] : i \in 1..2}
          /\ N!GoodReview(review')
     ELSE IF step = "passive" /\ step' # step THEN review' = N!Idle
          ELSE UNCHANGED review
]_vars

\* @ref LLP 0463#b3 @invariant INV-CUT
PublicationFresh == [][
  screen' # screen => screen'.values = <<Token, Token>>
]_vars

\* @ref LLP 0463#b4
RootSteps == [][
  CASE requests' # requests -> R!Request(RequestRow)
    [] screen' # screen -> R!Publication(Frame(screen'), <<>>)
    [] window = "layout" /\ window' = "passive" -> R!Layout(<<W!Event(2, 1, "layout-setup"),
                      W!Event(1, 1, "layout-setup")>>, TRUE)
    [] window = "passive" /\ window' = "idle" -> R!Passive(<<W!Event(1, 1, "passive-setup")>>)
    [] painted' # painted -> R!Paint
    [] OTHER -> UNCHANGED <<requests, Frame(screen), RootPhase, events, painted>>
]_vars

\* @ref LLP 0463#b5
BatchOnMutation == [][O!Publish(screen') \/ UNCHANGED screen]_vars

\* @ref LLP 0463#b6
CutServiced == <>(step = "done" /\ screen.id = MaxCommits /\ painted = screen.id)
\* @ref LLP 0463#b6
StoreCutEnabled ==
  /\ (step # "done" => ENABLED (Service /\ Next /\ CutTurn))
  /\ (version < LastVersion /\ step \in {"seal", "read", "review"} =>
       ENABLED (Write /\ Next /\ version' = version + 1))
  /\ (window \in {"idle", "passive"} /\ painted < screen.id =>
       ENABLED (Paint /\ Next /\ painted' = screen.id))

====
