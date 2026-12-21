---- MODULE ExternalStores ----
EXTENDS Integers, Sequences
CONSTANTS Snapshots, Subscriptions, Initial, Sync, Deferred, MaxUpdates, MaxCommits
VARIABLES version, listening, samples, attempt, cut, observation
VARIABLES screen, ticket, window, events, painted
VARIABLES submitted, receipts, applied

B == INSTANCE StoreWorkBoundary
S == INSTANCE ExternalStoreContract
C == INSTANCE RenderCommitContract
U == INSTANCE ConcurrentUpdatesContract WITH screen <- applied
P == INSTANCE ExternalStoresContract WITH published <- screen

BV == <<version, listening, samples>>
SV == <<observation>>
CV == <<screen, ticket, window, events, painted>>
UV == <<submitted, receipts, applied>>
AV == <<attempt, cut>>
vars == <<BV, SV, CV, UV, AV>>
Init ==
  /\ B!Init(Initial) /\ S!Init /\ C!Init /\ U!Init
  /\ attempt = "none" /\ cut = 1

PendingSync ==
  \E i \in DOMAIN submitted : i \notin receipts /\ submitted[i].lane = Sync
PendingDeferred(lane) ==
  \E i \in DOMAIN submitted : i \notin receipts /\ submitted[i].lane = lane
AnyRequest(value) ==
  \E i \in DOMAIN screen.values : S!Changed(screen.values[i], value)

Write(value) ==
  /\ window # "mutation"
  /\ B!Write(value)
  /\ IF listening
     THEN /\ S!Offer(S!Checking("notify", screen.values[1], value, S!Changed(screen.values[1], value)))
          /\ IF AnyRequest(value) THEN U!Dispatch(Sync) ELSE UNCHANGED UV
     ELSE UNCHANGED <<SV, UV>>
  /\ UNCHANGED <<CV, AV>>

Dispatch(lane) ==
  /\ lane \in Deferred
  /\ U!Dispatch(lane)
  /\ UNCHANGED <<BV, SV, CV, AV>>

Start(lane) ==
  /\ window = "idle" /\ attempt = "none"
  /\ lane \in Deferred /\ PendingDeferred(lane)
  /\ B!Clear
  /\ attempt' = "deferred" /\ cut' = Len(submitted) + 1
  /\ UNCHANGED <<SV, CV, UV>>

Read(value) ==
  /\ window = "idle" /\ attempt = "deferred" /\ Len(samples) < 2
  /\ S!Offer(S!Reading(version, value))
  /\ B!Save(value, screen.id = 0 \/ value # screen.values[Len(samples) + 1])
  /\ UNCHANGED <<AV, CV, UV>>

RetryRequired == \E s \in B!ReviewSet : S!Changed(s.before, s.current)
Batch(values) == [id |-> screen.id + 1, values |-> values]

Accept ==
  /\ attempt = "deferred" /\ Len(samples) = 2
  /\ ~PendingSync
  /\ S!Offer(S!Reviewing(B!ReviewSet, FALSE))
  /\ C!Begin(Batch(B!Values))
  /\ attempt' = "accepted" /\ UNCHANGED cut
  /\ UNCHANGED <<BV, UV>>

\* A blocking attempt reads both slots without a yield. A review retry keeps
\* the deferred cut. Notification work instead takes the current sync cut.
Blocking(value) ==
  /\ window = "idle"
  /\ (PendingSync \/ (attempt = "deferred" /\ Len(samples) = 2 /\ RetryRequired))
  /\ IF PendingSync THEN S!Offer(S!Reading(version, value))
     ELSE /\ S!Offer(S!Reviewing(B!ReviewSet, TRUE)) /\ S!Reads(version, value)
  /\ C!Begin(Batch(<<value, value>>))
  /\ B!Clear
  /\ attempt' = IF PendingSync THEN "sync" ELSE "accepted"
  /\ cut' = IF PendingSync THEN Len(submitted) + 1 ELSE cut
  /\ UNCHANGED UV

Publish ==
  /\ C!Mutation(<<>>)
  /\ U!Publication(cut, IF attempt = "sync" THEN {Sync} ELSE Deferred)
  /\ B!Clear
  /\ attempt' = "none" /\ cut' = 1
  /\ UNCHANGED SV

Layout ==
  /\ C!Layout(<<>>, ~listening)
  /\ UNCHANGED <<BV, SV, UV, AV>>

Subscribe ==
  /\ C!Passive(<<>>)
  /\ S!Replace(S!NoSubscription, "pair", S!NoSubscription, "pair")
  /\ S!Offer(S!Checking("refresh", screen.values[1], version, S!Changed(screen.values[1], version)))
  /\ IF AnyRequest(version) THEN U!Dispatch(Sync) ELSE UNCHANGED UV
  /\ B!Activate
  /\ UNCHANGED AV

Next ==
  \/ Publish \/ Layout \/ Subscribe \/ Accept
  \/ \E value \in Snapshots : Write(value) \/ Read(value) \/ Blocking(value)
  \/ \E lane \in Deferred : Dispatch(lane) \/ Start(lane)

Bound == Len(submitted) <= MaxUpdates /\ screen.id <= MaxCommits
Spec == Init /\ [][Next]_vars

\* @ref LLP 0043#b1
StoreHandoff ==
  /\ S!Allows(observation)
  /\ (listening => screen.id > 0)

\* @ref LLP 0043#b1
SyncHandoff == [][
  (((version' # version /\ listening) \/ (~listening /\ listening')) =>
    IF AnyRequest(version') THEN U!Dispatch(Sync) ELSE UNCHANGED UV)
]_vars

\* @ref LLP 0043#b2
UntrackedCovered ==
  attempt = "deferred" /\ ~PendingSync =>
    \A i \in DOMAIN samples : ~samples[i].registered => samples[i].value = version

\* @ref LLP 0043#b3
PublicationEnabled ==
  /\ (window # "mutation" /\ Len(submitted) < MaxUpdates =>
       \A value \in Snapshots : ENABLED (Write(value) /\ Next /\ version' = value))
  /\ (Len(submitted) < MaxUpdates => \A lane \in Deferred : ENABLED (Dispatch(lane) /\ Next /\ Len(submitted') = Len(submitted) + 1 /\ submitted'[Len(submitted')].lane = lane))
  /\ (window = "idle" /\ attempt = "none" =>
       \A lane \in Deferred : PendingDeferred(lane) => ENABLED (Start(lane) /\ Next /\ attempt' = "deferred" /\ cut' = Len(submitted) + 1))
  /\ (window = "idle" /\ attempt = "deferred" /\ Len(samples) < 2 => ENABLED (Read(version) /\ Next /\ Len(samples') = Len(samples) + 1 /\ samples'[Len(samples')].value = version))
  /\ (window = "idle" /\ (PendingSync \/ (attempt = "deferred" /\ Len(samples) = 2)) =>
       ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' \in {"idle", "passive"}))
  /\ (window = "passive" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0043#b3
PublicationReady ==
  window = "mutation" =>
    /\ cut \in 1..(Len(submitted) + 1)
    /\ \A i \in DOMAIN ticket.values : ticket.values[i] = version

SavedRead ==
  /\ attempt = "deferred" /\ Len(samples) < 2
  /\ UNCHANGED <<version, listening, AV, CV, UV>>
  /\ observation' = S!Reading(version, version)
  /\ LET changed == IF screen.id = 0 THEN TRUE ELSE screen.values[Len(samples) + 1] # version
     IN samples' = Append(samples, [value |-> version, registered |-> changed])

Admission ==
  /\ window = "idle" /\ UNCHANGED <<version, listening, screen, UV>>
  /\ ticket'.values = <<version, version>>
  /\ IF PendingSync
     THEN /\ attempt' = "sync" /\ cut' = Len(submitted) + 1
          /\ observation' = S!Reading(version, version) /\ samples' = <<>>
     ELSE /\ attempt = "deferred" /\ Len(samples) = 2
          /\ attempt' = "accepted" /\ UNCHANGED cut
          /\ LET offered == {[before |-> samples[i].value, current |-> version] :
                              i \in {j \in DOMAIN samples : samples[j].registered}}
                 retry == \E row \in offered : row.before # version
             IN /\ observation' = S!Reviewing(offered, retry)
                /\ samples' = (IF retry THEN <<>> ELSE samples)

\* @ref LLP 0043#b3
AdmissionCut == [][
  /\ (version' # version =>
       /\ window # "mutation" /\ UNCHANGED <<listening, samples, CV, AV>>
       /\ (~listening => UNCHANGED UV))
  /\ listening' = (listening \/ (window = "passive" /\ window' = "idle"))
  /\ (submitted' # submitted => \E lane \in Deferred \cup {Sync} : U!Dispatch(lane))
  /\ (window # "mutation" \/ window' # "layout" => UNCHANGED <<receipts, applied, screen>>)
  /\ IF window = "mutation"
     THEN /\ UNCHANGED <<version, listening, ticket>>
          /\ IF window' = "layout"
             THEN /\ screen' = ticket /\ samples' = <<>> /\ attempt' = "none" /\ cut' = 1
                  /\ U!Publication(cut, IF attempt = "sync" THEN {Sync} ELSE Deferred)
             ELSE window' = "mutation" /\ UNCHANGED <<samples, AV>>
     ELSE IF window' = "mutation" THEN Admission
     ELSE IF attempt = "none" /\ attempt' = "deferred"
          THEN window = "idle" /\ cut' = Len(submitted) + 1 /\ samples' = <<>> /\ UNCHANGED <<version, UV>>
          ELSE IF samples' # samples THEN SavedRead ELSE UNCHANGED AV
]_vars

\* @ref LLP 0043#b4 @invariant INV-TEAR
NoTear == P!Coherent(screen.values)

\* @ref LLP 0043#b5
RefinesPublic == [][P!Publish(screen') \/ UNCHANGED screen]_vars
====
