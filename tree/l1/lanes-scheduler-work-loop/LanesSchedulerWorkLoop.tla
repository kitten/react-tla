---- MODULE LanesSchedulerWorkLoop ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberLane.js,
\* ReactFiberRootScheduler.js, ReactFiberWorkLoop.js and Scheduler.js.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxOffers, Window, SchedulerIds, MaxDelay
Sync == "sync"
Transition == "transition"
Idle == "idle"
Deferred == {Transition, Idle}
Classes == {Sync} \cup Deferred
Expiring == {Sync, Transition}

VARIABLES pending, selected
VARIABLES task, now, hostYield, checking, rememberedId, rememberedExpiration
VARIABLES submitted, receipts, acknowledged
VARIABLES screen, ticket, window, events, painted
VARIABLES deadline, expired, batch

L == INSTANCE LaneSelection WITH DeferredClassCount <- Cardinality(Deferred)
S == INSTANCE SchedulerContract WITH Ids <- SchedulerIds
U == INSTANCE ConcurrentUpdatesContract WITH screen <- acknowledged
R == INSTANCE RenderCommitContract
B == INSTANCE StarvationBoundary
Kinds == [i \in DOMAIN submitted |-> submitted[i].lane]
P == INSTANCE StarvationContract WITH offered <- Kinds, committed <- receipts

lv == <<pending, selected>>
sv == <<task, now, hostYield, checking, rememberedId, rememberedExpiration>>
uv == <<submitted, receipts, acknowledged>>
rv == <<screen, ticket, window, events, painted>>
bv == <<deadline, expired, batch>>
vars == <<lv, sv, uv, rv, bv>>

Init == L!Init /\ S!Init /\ U!Init /\ R!Init /\ B!Init
\* One root callback, no other Scheduler clients in this fixture.
RootTask == CHOOSE id \in SchedulerIds : TRUE
Ready == S!Live(RootTask)
Running == task[RootTask].place = "running"
Quiescent == window = "idle" /\ batch = B!Empty /\ ~Running

Highest == IF Sync \in pending THEN Sync ELSE IF Transition \in pending THEN Transition ELSE Idle

Offer(lane, replaceTask) ==
  /\ Quiescent
  /\ L!Request(lane) /\ U!Dispatch(lane)
  /\ B!Scan(pending', now) /\ UNCHANGED batch
  /\ (replaceTask => Ready /\ (lane = Sync \/ (lane = Transition /\ Highest = Idle)))
  /\ (Ready /\ lane = Transition /\ Highest = Idle => replaceTask)
  /\ IF replaceTask THEN S!Cancel(RootTask) ELSE UNCHANGED sv
  /\ UNCHANGED rv

Schedule ==
  /\ Quiescent /\ pending # {} /\ Highest # Sync
  /\ S!Schedule(RootTask, IF Highest = Idle THEN "idle" ELSE "normal", 0)
  /\ B!Scan(pending, now) /\ UNCHANGED <<batch, lv, uv, rv>>

DeadlineRelevant ==
  Ready /\ (now < task[RootTask].expiration \/
           \E l \in pending \cap Expiring : now < deadline[l])

Tick == DeadlineRelevant /\ S!Tick /\ UNCHANGED <<lv, uv, rv, bv>>
Host(flag) == S!SetHostYield(flag) /\ UNCHANGED <<lv, uv, rv, bv>>
Start == Quiescent /\ Highest # Sync /\ S!Start /\ UNCHANGED <<lv, uv, rv, bv>>

Yield ==
  /\ Running /\ batch = B!Empty
  /\ hostYield /\ B!TimeSlice(Highest, Sync)
  /\ S!Continue /\ B!Scan(pending, now)
  /\ UNCHANGED <<batch, lv, uv, rv>>

Arm ==
  /\ window = "idle" /\ pending # {} /\ batch = B!Empty
  /\ IF Highest = Sync THEN ~Running ELSE Running
  /\ B!Capture(Highest, Len(submitted) + 1)
  /\ LET nextReceipts == receipts \cup {i \in DOMAIN submitted : submitted[i].lane = Highest}
     IN R!Begin([id |-> screen.id + 1, values |-> SelectSeq(U!Indices(Len(submitted)),
                                                         LAMBDA i: i \in nextReceipts)])
  /\ UNCHANGED <<sv, lv, uv, deadline, expired>>

Publish ==
  /\ window = "mutation"
  /\ R!Mutation(<<>>) /\ U!Publication(batch.cut, {batch.lane})
  /\ L!Select({batch.lane}, {})
  /\ B!Scan(pending', now) /\ B!Release
  /\ IF Running THEN S!Finish ELSE UNCHANGED sv

Layout == R!Layout(<<>>, FALSE) /\ UNCHANGED <<sv, lv, uv, bv>>

Next == (\E l \in Classes, replaceTask \in BOOLEAN : Offer(l, replaceTask)) \/ Schedule \/ Tick \/ Start \/ Yield \/ Arm \/ Publish \/ Layout
        \/ (\E flag \in BOOLEAN : Host(flag))

\* Fair servicing of the host's pending root work, not fairness of committing an update.
\* Arm and Yield are alternatives in the same fair callback turn.
Service == Schedule \/ Start \/ Arm \/ Yield \/ Publish \/ Layout
Spec == Init /\ [][Next]_vars /\ WF_vars(Service) /\ SF_vars(Tick)
Bound == Len(submitted) <= MaxOffers

\* @ref LLP 0046#b1
Handoff ==
  /\ pending = {submitted[i].lane : i \in DOMAIN submitted \ receipts}
  /\ Ready => pending \cap Deferred # {}
  /\ Running => (pending \cap Deferred # {} /\ Highest # Sync)
  /\ batch # B!Empty => (batch.cut = Len(submitted) + 1 /\ batch.lane = Highest /\ window = "mutation")

\* @ref LLP 0046#b2
Expiry ==
  /\ expired \subseteq pending \cap Expiring
  /\ \A l \in Classes : (deadline[l] # -1) = (l \in pending \cap Expiring)
  /\ (Running /\ Highest \in expired) => ~ENABLED Yield

\* @ref LLP 0046#b3 @invariant INV-ATOMIC
Atomic == [][(screen' # screen => R!Mutation(<<>>) /\ screen'.values = acknowledged')]_vars

\* @ref LLP 0046#b3
Children ==
  /\ L!Init /\ S!Init /\ U!Init /\ R!Init
  /\ [][L!Next \/ UNCHANGED lv]_vars
  /\ [][S!Next \/ UNCHANGED sv]_vars
  /\ [][(\E l \in Classes : U!Dispatch(l)) \/ U!Publication(batch.cut, {batch.lane}) \/ UNCHANGED uv]_vars
  /\ [][R!Begin(ticket') \/ R!Mutation(<<>>) \/ R!Layout(<<>>, FALSE) \/ UNCHANGED rv]_vars

\* @ref LLP 0046#b4
RefinesPublic ==
  P!Init /\ [][(\E l \in Classes : P!Offer(l)) \/ P!Publish(receipts' \ receipts) \/
                UNCHANGED <<Kinds, receipts>>]_vars

FiniteOffers == <>[][UNCHANGED submitted]_vars

\* @ref LLP 0046#b5 @invariant INV-STARVE
Starve == FiniteOffers => \A l \in Expiring : P!Progress(l)

\* @ref LLP 0046#b6
IdleProgress == (FiniteOffers /\ <>[](~hostYield)) => P!Progress(Idle)
\* @ref LLP 0046#b5
LanesSchedulerWorkLoopEnabled ==
  /\ Quiescent /\ Len(submitted) < MaxOffers =>
       \A lane \in Classes, cancel \in BOOLEAN :
         LET mayCancel == Ready /\ (lane = Sync \/ (lane = Transition /\ Highest = Idle))
             mustCancel == Ready /\ lane = Transition /\ Highest = Idle
         IN (cancel => mayCancel) /\ (mustCancel => cancel) =>
              ENABLED (Offer(lane, cancel) /\ Next /\
                       (IF cancel THEN task'[RootTask] = S!Blank ELSE UNCHANGED sv) /\
                       Len(submitted') = Len(submitted) + 1 /\
                       submitted'[Len(submitted')].lane = lane)
  /\ ENABLED (Host(~hostYield) /\ Next /\ hostYield' # hostYield)
  /\ DeadlineRelevant => ENABLED (Tick /\ Next /\ now' = now + 1)
  /\ Quiescent /\ pending # {} /\ Highest # Sync /\ task[RootTask].place = "free" =>
       ENABLED (Schedule /\ Service /\ Next /\ Ready' /\
                task'[RootTask].priority = (IF Highest = Transition THEN "normal" ELSE "idle"))
  /\ Quiescent /\ Highest # Sync /\ Ready /\ (~hostYield \/ now >= task[RootTask].expiration) =>
       ENABLED (Start /\ Service /\ Next /\ Running')
  /\ Running /\ hostYield /\ batch = B!Empty /\ B!TimeSlice(Highest, Sync) =>
       ENABLED (Yield /\ Service /\ Next /\ Ready')
  /\ pending # {} /\ batch = B!Empty /\ window = "idle" /\ (Running = (Highest # Sync)) =>
       ENABLED (Arm /\ Service /\ Next /\ window' = "mutation" /\ batch'.lane = Highest)
  /\ window = "mutation" => ENABLED (Publish /\ Service /\ Next /\ window' = "layout" /\ (Running => task'[RootTask] = S!Blank))
  /\ window = "layout" => ENABLED (Layout /\ Service /\ Next /\ window' = "idle")

====
