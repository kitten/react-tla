---- MODULE FlightSuspenseBridge ----
\* @ref LLP 0092#b6
\* Bridges L4 FlightClientContract to L0 SuspenseContract,
\* L1 SuspenseTransitionsContract, and L0 ErrorBoundariesContract
\* without changing any existing model.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS MaxSlots, ModelValues, ErrorValue, MaxSteps
ASSUME MaxSlots \in Nat /\ MaxSlots >= 2 /\ ModelValues # {} /\ MaxSteps \in Nat \ {0}

Values == ModelValues \cup {ErrorValue}
Slots == 0..(MaxSlots - 1)
UnusedEvents == 0

VARIABLES client, visible, scObs, ebObs
VARIABLES activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal, steps

FC == INSTANCE FlightClientContract WITH MaxSlots <- MaxSlots, Values <- Values,
                                         Escaped <- {}, MaxEvents <- 0,
                                         client <- client, events <- UnusedEvents
SC == INSTANCE SuspenseContract WITH Identities <- {1}, observation <- scObs
ST == INSTANCE SuspenseTransitionsContract WITH visible <- visible
EB == INSTANCE ErrorBoundariesContract WITH MaxDepth <- 0, Values <- {}, observation <- ebObs

vars == <<client, visible, scObs, ebObs,
          activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal, steps>>

ScreenOf(v) ==
  CASE v.view = "empty" -> SC!Empty
    [] v.view = "content" -> SC!Content(v.identity)
    [] OTHER -> [view |-> "fallback", identity |-> v.identity]

SlotFulfilled(s, slot) ==
  /\ slot \in s.reads
  /\ s.results[slot].kind = "fulfilled"

SlotRejected(s, slot) ==
  /\ slot \in s.reads
  /\ s.results[slot].kind \in {"rejected", "missing"}

SlotWaiting(s, slot) ==
  /\ slot \in s.reads
  /\ s.results[slot].kind = "waiting"

ValueCode(v) == IF v = "" THEN 1 ELSE 2

FrameFor(view, id, val, pending) ==
  ST!Frame(view, id, val, pending, val, 10, 10, FALSE)

Init ==
  /\ client = FC!Initial
  /\ ST!Init
  /\ scObs = SC!Event("idle", SC!Empty, SC!Empty, FALSE, 0)
  /\ ebObs = EB!Event("fault", <<<<>>, <<<<"empty", 0>>>>, <<"uncaught", 0>>>>)
  /\ activeSlot = 0
  /\ revealedSlot = -1
  /\ updateKind = "urgent"
  /\ suspended = FALSE
  /\ faulted = FALSE
  /\ faultCause = "none"
  /\ revealedVal = "none"
  /\ steps = 0

\* ---- Flight transport actions ----

DeliverRootModel(v) ==
  /\ steps < MaxSteps /\ v \in ModelValues
  /\ FC!Offer(client, FC!Deliver(FC!Row("model", 0, v, 0)), client')
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, scObs, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

DeliverRootRef(j) ==
  /\ steps < MaxSteps /\ j \in Slots \ {0}
  /\ FC!Offer(client, FC!Deliver(FC!Row("reference", 0, "", j)), client')
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, scObs, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

DeliverChildModel(j, v) ==
  /\ steps < MaxSteps /\ j \in Slots \ {0} /\ v \in ModelValues
  /\ FC!Offer(client, FC!Deliver(FC!Row("model", j, v, 0)), client')
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, scObs, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

DeliverError(slot) ==
  /\ steps < MaxSteps /\ slot \in Slots
  /\ FC!Offer(client, FC!Deliver(FC!Row("error", slot, ErrorValue, 0)), client')
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, scObs, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

CloseTransport ==
  /\ steps < MaxSteps
  /\ FC!Offer(client, FC!End, client')
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, scObs, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

\* ---- Flight client demand + Suspense / Transition / ErrorBoundary handoff ----

ReadRoot ==
  /\ steps < MaxSteps /\ ~faulted
  /\ FC!Offer(client, FC!Read(0), client')
  /\ activeSlot' = 0
  /\ updateKind' = "urgent"
  /\ suspended' = (client'.results[0].kind = "waiting")
  /\ scObs' = IF client'.results[0].kind = "waiting"
              THEN SC!Event("suspend", ScreenOf(visible), ScreenOf(visible), FALSE, 0)
              ELSE scObs
  /\ steps' = steps + 1
  /\ UNCHANGED <<visible, ebObs, revealedSlot, faulted, faultCause, revealedVal>>

ReadChild(j, kind) ==
  /\ steps < MaxSteps /\ ~faulted
  /\ visible.view = "content" /\ activeSlot = 0 /\ SlotFulfilled(client, 0) /\ client.results[0].ref = j
  /\ kind \in {"urgent", "background"}
  /\ FC!Offer(client, FC!Read(j), client')
  /\ activeSlot' = j
  /\ updateKind' = kind
  /\ suspended' = (client'.results[j].kind = "waiting")
  /\ IF client'.results[j].kind = "waiting" /\ kind = "background" THEN
       /\ ST!Publish(FrameFor("content", visible.identity, visible.value, TRUE), "background", FALSE)
       /\ scObs' = SC!Event("suspend", ScreenOf(visible), ScreenOf(visible), FALSE, 0)
     ELSE
       /\ UNCHANGED visible
       /\ scObs' = IF client'.results[j].kind = "waiting"
                   THEN SC!Event("suspend", ScreenOf(visible), ScreenOf(visible), FALSE, 0)
                   ELSE scObs
  /\ steps' = steps + 1
  /\ UNCHANGED <<ebObs, revealedSlot, faulted, faultCause, revealedVal>>

ShowFallback ==
  /\ steps < MaxSteps /\ ~faulted
  /\ SlotWaiting(client, activeSlot)
  /\ updateKind = "urgent"
  /\ visible.view # "fallback"
  /\ LET before == ScreenOf(visible)
         after == SC!Placeholder(before)
         nextFrame == FrameFor("fallback", visible.identity, visible.value, FALSE)
     IN /\ ST!Publish(nextFrame, "urgent", FALSE)
        /\ scObs' = SC!Event("fallback", before, after, FALSE, 0)
  /\ steps' = steps + 1
  /\ UNCHANGED <<client, ebObs, activeSlot, revealedSlot, updateKind, suspended, faulted, faultCause, revealedVal>>

RevealContent ==
  /\ steps < MaxSteps /\ ~faulted
  /\ SlotFulfilled(client, activeSlot)
  /\ LET res == client.results[activeSlot]
         valStr == IF res.ref # 0 THEN "shell" ELSE res.value
         code == ValueCode(res.value)
         before == ScreenOf(visible)
         after == SC!Content(1)
         nextFrame == FrameFor("content", 1, code, FALSE)
     IN /\ (visible.view # "content" \/ visible.pending \/ activeSlot # revealedSlot)
        /\ ST!Publish(nextFrame, updateKind, TRUE)
        /\ scObs' = SC!Event("content", before, after, TRUE, 1)
        /\ suspended' = FALSE
        /\ revealedSlot' = activeSlot
        /\ revealedVal' = valStr
  /\ steps' = steps + 1
  /\ UNCHANGED <<client, ebObs, activeSlot, updateKind, faulted, faultCause>>

FaultOnRejection ==
  /\ steps < MaxSteps /\ ~faulted
  /\ SlotRejected(client, activeSlot)
  /\ LET cause == IF client.results[activeSlot].kind = "rejected" THEN "server-error" ELSE "missing-at-eof"
     IN /\ faulted' = TRUE
        /\ faultCause' = cause
        /\ suspended' = FALSE
        /\ ebObs' = EB!Event("fault", <<<<"handles">>, <<<<"fallback", 1>>>>, <<"caught", 1>>>>)
  /\ steps' = steps + 1
  /\ UNCHANGED <<client, visible, scObs, activeSlot, revealedSlot, updateKind, revealedVal>>

Next ==
  \/ \E v \in ModelValues : DeliverRootModel(v)
  \/ \E j \in Slots \ {0} : DeliverRootRef(j)
  \/ \E j \in Slots \ {0}, v \in ModelValues : DeliverChildModel(j, v)
  \/ \E slot \in Slots : DeliverError(slot)
  \/ CloseTransport
  \/ ReadRoot
  \/ \E j \in Slots \ {0}, kind \in {"urgent", "background"} : ReadChild(j, kind)
  \/ ShowFallback
  \/ RevealContent
  \/ FaultOnRejection

Spec == Init /\ [][Next]_vars

\* @ref LLP 0092#b6
NoRevealWithoutFulfilledRow ==
  /\ (revealedSlot # -1 =>
       LET result == client.results[revealedSlot]
       IN /\ SlotFulfilled(client, revealedSlot)
          /\ revealedVal = (IF result.ref = 0 THEN result.value ELSE "shell")
          /\ visible.value = (IF result.value = "" THEN 1 ELSE 2))
  /\ (scObs.kind = "content" => revealedSlot # -1 /\ SlotFulfilled(client, revealedSlot))
  /\ (visible.view = "content" => revealedSlot # -1 /\ SlotFulfilled(client, revealedSlot))

\* @ref LLP 0092#b6
TransitionPreservesContentWhileWaiting ==
  /\ (SlotWaiting(client, activeSlot) => suspended)
  /\ (~faulted => visible.pending = (updateKind = "background" /\ suspended))
  /\ (updateKind = "background" /\ ~faulted) => visible.view = "content"

\* @ref LLP 0092#b6
RejectionRoutesToErrorBoundary ==
  /\ EB!Allows(ebObs)
  /\ faulted =>
       /\ ebObs = EB!Event("fault", <<<<"handles">>, <<<<"fallback", 1>>>>, <<"caught", 1>>>>)
       /\ SlotRejected(client, activeSlot)
       /\ faultCause = (IF client.results[activeSlot].kind = "rejected" THEN "server-error" ELSE "missing-at-eof")
       /\ ~suspended

\* @ref LLP 0092#b6
ClosePreservesDeliveredContent ==
  (client.closed /\ activeSlot \in client.reads /\ client.rows[activeSlot] # FC!Empty /\
   client.rows[activeSlot].kind \in {"model", "reference"}) =>
    client.results[activeSlot].kind = "fulfilled"

ReadOutcome(i, k) ==
  LET wait == client.rows[i] = FC!Empty /\ ~client.closed
      before == ScreenOf(visible)
  IN /\ client'.reads = client.reads \cup {i}
     /\ activeSlot' = i /\ updateKind' = k /\ suspended' = wait
     /\ scObs' = (IF wait THEN SC!Event("suspend", before, before, FALSE, 0) ELSE scObs)
     /\ visible' = (IF wait /\ k = "background" THEN [visible EXCEPT !.pending = TRUE] ELSE visible)

FallbackOutcome ==
  /\ visible' = FrameFor("fallback", visible.identity, visible.value, FALSE)
  /\ scObs' = SC!Event("fallback", ScreenOf(visible), ScreenOf(visible'), FALSE, 0)

RevealOutcome ==
  /\ revealedSlot' = activeSlot /\ ~suspended'
  /\ visible'.view = "content" /\ visible'.identity = 1 /\ ~visible'.pending
  /\ scObs' = SC!Event("content", ScreenOf(visible), ScreenOf(visible'), TRUE, 1)

\* @ref LLP 0092#b6
BridgeAvailability ==
  steps < MaxSteps =>
    /\ (~client.closed =>
         /\ ENABLED (CloseTransport /\ Next /\ client'.closed)
         /\ \A i \in Slots :
              client.rows[i] = FC!Empty =>
                /\ ENABLED (DeliverError(i) /\ Next /\ client'.rows[i] = FC!Row("error", i, ErrorValue, 0))
                /\ IF i = 0 THEN
                     /\ \A value \in ModelValues :
                          ENABLED (DeliverRootModel(value) /\ Next /\ client'.rows[0] = FC!Row("model", 0, value, 0))
                     /\ \A slot \in Slots \ {0} :
                          ENABLED (DeliverRootRef(slot) /\ Next /\ client'.rows[0] = FC!Row("reference", 0, "", slot))
                   ELSE \A value \in ModelValues :
                          ENABLED (DeliverChildModel(i, value) /\ Next /\ client'.rows[i] = FC!Row("model", i, value, 0)))
    /\ (~faulted =>
         /\ (0 \notin client.reads => ENABLED (ReadRoot /\ Next /\ ReadOutcome(0, "urgent")))
         /\ (activeSlot = 0 /\ revealedSlot = 0 /\ client.results[0].ref # 0 =>
              LET child == client.results[0].ref IN
                \A k \in {"urgent", "background"} :
                  ENABLED (ReadChild(child, k) /\ Next /\ ReadOutcome(child, k)))
         /\ (SlotWaiting(client, activeSlot) /\ updateKind = "urgent" /\ visible.view # "fallback" =>
              ENABLED (ShowFallback /\ Next /\ FallbackOutcome))
         /\ (SlotFulfilled(client, activeSlot) /\ activeSlot # revealedSlot =>
              ENABLED (RevealContent /\ Next /\ RevealOutcome))
         /\ (SlotRejected(client, activeSlot) => ENABLED (FaultOnRejection /\ Next /\ faulted')))

\* @ref LLP 0092#b6
RefinesFlightAndSuspenseContracts ==
  /\ SC!Allows(scObs)
  /\ [][ /\ steps' = 1 + steps
         /\ SC!Allows(scObs')
         /\ IF client' # client
            THEN /\ \E e \in FC!Alphabet :
                      FC!Offer(client, e, client') /\ FC!OfferEffect(client, e, client')
                 /\ FC!ReadResults'
                 /\ UNCHANGED <<ebObs, revealedSlot, revealedVal, faulted, faultCause>>
                 /\ IF client'.reads = client.reads
                    THEN UNCHANGED <<visible, scObs, activeSlot, updateKind, suspended>>
                    ELSE /\ ~faulted /\ activeSlot' \notin client.reads
                         /\ IF activeSlot' = 0 THEN updateKind' = "urgent"
                            ELSE activeSlot = 0 /\ revealedSlot = 0 /\ visible.view = "content"
                                 /\ updateKind' \in {"urgent", "background"}
                         /\ ReadOutcome(activeSlot', updateKind')
            ELSE /\ ~faulted /\ UNCHANGED <<activeSlot, updateKind>>
                 /\ CASE faulted' ->
                           SlotRejected(client, activeSlot)
                           /\ UNCHANGED <<visible, scObs, revealedSlot, revealedVal>>
                      [] revealedSlot' # revealedSlot ->
                           SlotFulfilled(client, activeSlot) /\ RevealOutcome
                           /\ UNCHANGED <<ebObs, faultCause>>
                      [] OTHER ->
                           SlotWaiting(client, activeSlot) /\ updateKind = "urgent"
                           /\ visible.view # "fallback" /\ FallbackOutcome
                           /\ UNCHANGED <<ebObs, faultCause, revealedVal, suspended>>
         /\ (visible' = visible \/
               \E comp \in BOOLEAN : ST!Publish(visible', updateKind', comp))
       ]_vars
====
