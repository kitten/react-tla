---- MODULE Reconciler ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Inputs, MaxOffers, MaxChanges, Versions
VARIABLES requests, store, ready, work, changes, expired
VARIABLES submitted, receipts, acknowledged
VARIABLES screen, ticket, window, events, painted, attached, retired

Sync == "sync"
Deferred == {"transition", "idle"}
Expiring == {Sync, "transition"}

T == INSTANCE RootTreeBoundary
W == INSTANCE RootWorkBoundary
U == INSTANCE ConcurrentUpdatesContract WITH screen <- acknowledged
C == INSTANCE RenderCommitContract
groups == <<requests, store, ready, work, changes, expired>>
uv == <<submitted, receipts, acknowledged>>
rv == <<screen, ticket, window, events, painted>>
vars == <<groups, uv, rv, attached, retired>>
PublicEmpty == [id |-> 0, applied |-> {}, children |-> <<>>, context |-> 0,
                 contextReads |-> <<>>, storeReads |-> <<>>]
Visible == IF screen.id = 0 THEN PublicEmpty ELSE screen.values[1]
Phase == IF window \in {"layout", "passive"} THEN window ELSE "settled"
Kinds == [i \in DOMAIN submitted |-> submitted[i].lane]
Waiting == DOMAIN submitted \ receipts
ExpiringWaiting == {i \in Waiting : Kinds[i] \in Expiring}
Selected == IF \E i \in Waiting : Kinds[i] = Sync THEN Sync
            ELSE IF \E i \in Waiting : Kinds[i] = "transition" THEN "transition" ELSE "idle"

Eligible == W!Eligible(submitted)
Included == receipts \cup Eligible
Prefix(ids) == SelectSeq(U!Indices(Len(requests)), LAMBDA i: i \in ids)
Payload(ids) == IF ids = {} THEN [children |-> <<>>, context |-> 0]
                ELSE LET order == Prefix(ids) IN requests[order[Len(order)]]
Evaluate(ids, readings) ==
  LET payload == Payload(ids) IN
  [id |-> screen.id + 1, applied |-> ids,
   children |-> T!Reconcile(Visible.children, payload.children, screen.id + 1),
   context |-> payload.context, contextReads |-> [i \in DOMAIN readings |-> readings[i][1]],
   storeReads |-> [i \in DOMAIN readings |-> readings[i][2]]]

TreeValues(frame) ==
  <<frame, T!Spine[2], T!Spine[3], T!Spine[4]>> \o
  (IF T!EffectBranch(frame) THEN <<[parent |-> 1, role |-> "branch"],
                                   [parent |-> 5, role |-> "branch-child"]>> ELSE <<>>)

Pair(first, second, kind) == <<C!Event(first, 1, kind), C!Event(second, 1, kind)>>
Plan(frame) ==
  LET begins == ~T!EffectBranch(Visible) /\ T!EffectBranch(frame)
      ends == T!EffectBranch(Visible) /\ ~T!EffectBranch(frame)
      changesContext == Visible.id = 0 \/ Visible.context # frame.context
      Cleanups(k) == (IF ends THEN Pair(5, 6, k) ELSE <<>>) \o
                     (IF changesContext /\ Visible.id # 0 THEN Pair(4, 3, k) ELSE <<>>)
      Setups(k) == (IF begins THEN Pair(6, 5, k) ELSE <<>>) \o
                   (IF changesContext THEN Pair(4, 3, k) ELSE <<>>)
  IN [mutation |-> Cleanups("layout-clean"), layout |-> Setups("layout-setup"),
      passive |-> Cleanups("passive-clean") \o Setups("passive-setup")]
Batch(frame) == [id |-> frame.id, values |-> TreeValues(frame), effects |-> Plan(frame)]
Owes == ticket.effects.passive # <<>>

ChildEvent(frame) ==
  LET old == Visible.children
      new == frame.children
      requested == Payload(frame.applied).children
  IN
  [before |-> old, visible |-> new, requested |-> requested,
   began |-> T!Fresh(old, new), ended |-> T!Retired(old, new)]
Content(frame) ==
  [view |-> IF frame.id = 0 THEN "empty" ELSE "content",
   identity |-> IF frame.id = 0 THEN 0 ELSE 1,
   value |-> frame.context, pending |-> FALSE, input |-> frame.context,
   base |-> IF frame.id = 0 THEN 10 ELSE frame.context,
   optimistic |-> IF frame.id = 0 THEN 10 ELSE frame.context, actionPending |-> FALSE]
RefName(name, names) == IF name \in names THEN "live" ELSE "clear"

UnusedObservation == 0
K == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {}, MaxChildren <- 0,
                                        observation <- UnusedObservation
X == INSTANCE ExternalStoresContract WITH Snapshots <- Versions, published <- T!StoreFrame(Visible)
P == INSTANCE ContextPropagationContract WITH visible <- T!ContextFrame(Visible)
S == INSTANCE SuspenseTransitionsContract WITH visible <- Content(Visible)
F == INSTANCE StarvationContract WITH offered <- Kinds, committed <- receipts

Public == INSTANCE ReconcilerContract WITH Examples <- Inputs, MaxRequests <- MaxOffers,
            visible <- Visible, phase <- Phase, callbacks <- events

EffectsRef(name) == INSTANCE EffectsRefsContract WITH
  published <- RefName(name, T!Names(Visible.children)),
  refValue <- RefName(name, attached),
  window <- IF window = "layout" THEN "await-layout" ELSE "settled"

Init ==
  /\ T!Init /\ W!Init /\ U!Init /\ C!Init
  /\ changes = 0 /\ expired = FALSE /\ attached = {} /\ retired = {}

Offer(input) ==
  /\ window # "mutation"
  /\ T!Submit(input) /\ U!Dispatch(input.class)
  /\ UNCHANGED <<store, ready, work, changes, expired, rv, attached, retired>>

Notify(version) ==
  /\ window # "mutation"
  /\ T!Notify(version) /\ changes' = changes + 1
  /\ UNCHANGED <<work, expired, uv, rv, attached, retired>>

Readiness(flag) ==
  /\ window # "mutation"
  /\ T!SetReady(flag) /\ changes' = changes + 1
  /\ UNCHANGED <<work, expired, uv, rv, attached, retired>>

Clock ==
  /\ ExpiringWaiting # {} /\ ~expired
  /\ expired' = TRUE
  /\ UNCHANGED <<requests, store, ready, work, changes, uv, rv, attached, retired>>

Start ==
  /\ window = "idle" /\ ready /\ Waiting # {}
  /\ W!Capture(Len(submitted) + 1, Selected)
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, rv, attached, retired>>

Readers == Len(T!Owners)
Read ==
  /\ Len(work.readings) < Readers
  /\ W!Read(Payload(Included).context, store)
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, rv, attached, retired>>

Yield ==
  /\ work.class \in Deferred /\ ~expired
  /\ Len(work.readings) \in 1..(Readers - 1)
  /\ W!Pause
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, rv, attached, retired>>

Resume ==
  /\ W!Resume
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, rv, attached, retired>>

Stale == \E value \in T!Member(work.readings) : value[2] # store
Preempted == work.class # Sync /\ Selected = Sync
Discard ==
  /\ work.stage \in {"running", "paused"}
  /\ (~ready \/ Stale \/ Preempted)
  /\ W!Release
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, rv, attached, retired>>

Seal ==
  /\ ready /\ ~Stale /\ ~Preempted
  /\ Len(work.readings) = Readers
  /\ W!Seal
  /\ C!Begin(Batch(Evaluate(Included, work.readings)))
  /\ UNCHANGED <<requests, store, ready, changes, expired, uv, attached, retired>>

Publish ==
  /\ work.stage = "sealed"
  /\ C!Mutation(ticket.effects.mutation)
  /\ U!Publication(work.cut, {work.class})
  /\ W!Release
  /\ retired' = retired \cup (T!Names(Visible.children) \ T!Names(Visible'.children))
  /\ attached' = attached \cap T!Names(Visible'.children)
  /\ expired' = (expired /\ ExpiringWaiting' # {})
  /\ UNCHANGED <<requests, store, ready, changes>>

Layout ==
  /\ window = "layout" /\ C!Layout(ticket.effects.layout, Owes)
  /\ attached' = T!Names(Visible.children)
  /\ UNCHANGED <<groups, uv, retired>>

Passive ==
  /\ window = "passive" /\ C!Passive(ticket.effects.passive)
  /\ UNCHANGED <<groups, uv, attached, retired>>

Paint == C!Paint /\ UNCHANGED <<groups, uv, attached, retired>>

Samples == {[class |-> "transition", children |-> <<<<"a", "item">>, <<"b", "item">>>>, context |-> 1],
            [class |-> "sync", children |-> <<<<"b", "item">>, <<"a", "replacement">>>>, context |-> 2]}

MoreSamples == Samples \cup {[class |-> "idle", children |-> <<<<"a", "item">>>>, context |-> 0]}

Next ==
  \/ (Len(requests) < MaxOffers /\ \E input \in Inputs : Offer(input))
  \/ (changes < MaxChanges /\ ((\E v \in Versions : Notify(v)) \/
                                  (\E flag \in BOOLEAN : Readiness(flag))))
  \/ Clock \/ Start \/ Read \/ Yield \/ Resume \/ Discard
  \/ Seal \/ Publish \/ Layout \/ Passive \/ Paint

Service == Start \/ Read \/ Resume \/ Discard \/ Seal \/ Publish \/ Layout \/ Passive
Spec == Init /\ [][Next]_vars /\ WF_vars(Service) /\ SF_vars(Clock)

\* @ref LLP 0060#b2
ExplorerOffers ==
  window # "mutation" /\ Len(requests) < MaxOffers =>
    \A e \in Inputs : ENABLED (Next /\ requests' = Append(requests, e))

\* @ref LLP 0060#b2
Handoff ==
  /\ Len(submitted) = Len(requests)
  /\ \A i \in DOMAIN requests : requests[i].class = Kinds[i]
  /\ work # W!None =>
      /\ Eligible \ receipts # {}
      /\ work.cut \in 1..(Len(submitted) + 1)
      /\ Len(work.readings) <= Readers
  /\ (work.stage = "sealed") = (window = "mutation")

\* @ref LLP 0060#b2
Frozen == [][W!Frozen]_vars

\* @ref LLP 0060#b3
RejectsDuplicateRootKeys ==
  ~ENABLED T!Submit([class |-> Sync, context |-> 17,
                     children |-> <<<<"a", "item">>, <<"a", "replacement">>>>])

\* @ref LLP 0060#b3
ChildAgreement ==
  /\ U!Init /\ C!Init /\ X!Init /\ P!Init /\ S!Init /\ F!Init
  /\ [][ /\ (requests' # requests => U!Dispatch(requests'[Len(requests')].class)
                                 /\ F!Offer(requests'[Len(requests')].class))
      /\ (ticket' # ticket => C!Begin(ticket'))
      /\ (window' = "passive" /\ window = "layout" => C!Layout(ticket.effects.layout, TRUE))
      /\ (window' = "idle" /\ window = "layout" => C!Layout(ticket.effects.layout, FALSE))
      /\ (window = "passive" /\ window' = "idle" =>
           window = "passive" /\ C!Passive(ticket.effects.passive))
      /\ (painted' # painted => C!Paint)
      /\ (screen' # screen =>
            /\ C!Mutation(ticket.effects.mutation)
            /\ U!Publication(work.cut, {work.class})
            /\ F!Publish(receipts' \ receipts)
            /\ X!Publish(T!StoreFrame(Visible'))
            /\ P!Publish(T!ContextFrame(Visible'))
            /\ S!Publish(Content(Visible'), IF work.class = Sync THEN "urgent" ELSE "background", ready)
            /\ K!Allows(ChildEvent(Visible'))
            /\ \A name \in T!Names(Visible.children) \cup T!Names(Visible'.children) :
                 EffectsRef(name)!Publish(RefName(name, T!Names(Visible'.children))))
      /\ (window = "layout" /\ window' # "layout" =>
            \A name \in T!Names(Visible.children) : EffectsRef(name)!Finish)
    ]_vars

\* @ref LLP 0060#b1
RefinesPublic ==
  Public!Init /\ [][(requests' # requests /\ Public!Request(requests'[Len(requests')]))
    \/ (screen' # screen /\ Public!Publication(Visible', ticket.effects.mutation))
    \/ (window = "layout" /\ Public!Layout(ticket.effects.layout, Owes))
    \/ (window = "passive" /\ Public!Passive(ticket.effects.passive))
    \/ Public!Paint]_<<requests, Visible, attached, Phase, events, painted, retired>>

\* @ref LLP 0060#b4 @invariant INV-RESUME
ResumeEquivalent ==
  window # "mutation" \/
    ticket = Batch(Evaluate(Included, T!Reads(<<Payload(Included).context, store>>)))

\* @ref LLP 0060#b5 @invariant INV-UPDATES
UpdatesExactlyOnce ==
  /\ receipts = Visible.applied
  /\ receipts \subseteq DOMAIN submitted
  /\ acknowledged = Prefix(receipts)
  /\ (Waiting = {} => acknowledged = U!Indices(Len(submitted)))

\* @ref LLP 0060#b5 @invariant INV-UPDATES
NoLostReceipt ==
  [][receipts \subseteq receipts' /\
     receipts' \ receipts = (IF screen' # screen THEN Eligible \ receipts ELSE {})]_vars

\* @ref LLP 0060#b6 @invariant INV-ATOMIC
Atomic ==
  [][ /\ (screen' # screen => work.stage = "sealed" /\ screen' = ticket)
      /\ (work.stage \in {"running", "paused"} => UNCHANGED <<screen, events, attached>>)
    ]_vars

\* Derive obligations from the previous and candidate trees without Plan or Pair.
RequiredCallbacks ==
  LET candidate == ticket.values[1]
      hasBranch(frame) == <<"a", "item">> \in T!Member(T!Descriptions(frame.children))
      old == hasBranch(Visible)
      new == hasBranch(candidate)
      changed == candidate.context # Visible.context
      removed == IF old /\ ~new THEN <<5, 6>> ELSE <<>>
      added == IF new /\ ~old THEN <<6, 5>> ELSE <<>>
      clean == removed \o (IF Visible.id # 0 /\ changed THEN <<4, 3>> ELSE <<>>)
      setup == added \o (IF Visible.id = 0 \/ changed THEN <<4, 3>> ELSE <<>>)
      log(nodes, k) == [i \in DOMAIN nodes |-> [node |-> nodes[i], slot |-> 1, kind |-> k]]
  IN /\ ticket.effects.mutation = log(clean, "layout-clean")
     /\ ticket.effects.layout = log(setup, "layout-setup")
     /\ ticket.effects.passive = log(clean, "passive-clean") \o log(setup, "passive-setup")

\* @ref LLP 0060#b7 @invariant INV-EFFECTS
EffectsOrdered ==
  /\ (window = "mutation" => RequiredCallbacks)
  /\ (window = "layout" => painted < screen.id)
  /\ \A i,j \in DOMAIN events :
       (i < j /\ events[i].kind = "passive-setup") => events[j].kind = "passive-setup"
  /\ (window # "mutation" /\ Visible.id # 0 =>
      /\ C!WalkOrder(events, "layout-clean", TRUE)
      /\ C!WalkOrder(events, "layout-setup", FALSE)
      /\ C!WalkOrder(events, "passive-clean", TRUE)
      /\ C!WalkOrder(events, "passive-setup", FALSE)
      /\ events = CASE window = "layout" -> ticket.effects.mutation
                     [] window = "passive" -> ticket.effects.mutation \o ticket.effects.layout
                     [] OTHER -> ticket.effects.mutation \o ticket.effects.layout \o ticket.effects.passive)

\* @ref LLP 0060#b7 @invariant INV-EFFECTS
EffectWindows ==
  [][ /\ (events' # events => window \in {"mutation", "layout", "passive"})
      /\ (window = "passive" => screen' = screen /\ ticket' = ticket)
    ]_vars

StableInputs == <>[][UNCHANGED requests]_vars /\ <>[]ready /\ <>[][UNCHANGED store]_vars
\* @ref LLP 0060#b8 @invariant INV-STARVE
Starvation ==
  /\ StableInputs => (\A k \in Expiring : F!Progress(k))
  /\ (StableInputs /\ <>[](~ENABLED Yield)) => F!Progress("idle")

\* @ref LLP 0060#b9 @invariant INV-TEAR
Coherent ==
  /\ \A v \in T!Member(Visible.contextReads) : v = Visible.context
  /\ Cardinality(T!Member(Visible.storeReads)) <= 1

\* @ref LLP 0060#b10 @invariant INV-REFS
LiveRefs ==
  /\ attached \subseteq T!Names(Visible.children)
  /\ (window # "layout" => attached = T!Names(Visible.children))
\* @ref LLP 0060#b8
ReconcilerEnabled ==
  /\ changes < MaxChanges /\ window # "mutation" =>
       /\ ENABLED (Readiness(~ready) /\ Next /\ ready' # ready /\ changes' = changes + 1)
       /\ \A v \in Versions \ {store} : ENABLED (Notify(v) /\ Next /\ store' = v /\ changes' = changes + 1)
  /\ ~expired /\ ExpiringWaiting # {} => ENABLED (Clock /\ Next /\ expired')
  /\ work = W!None /\ window = "idle" /\ Waiting # {} /\ ready =>
       ENABLED (Start /\ Service /\ Next /\ work'.stage = "running" /\ work'.class = Selected)
  /\ work.stage = "running" =>
       /\ Len(work.readings) < Readers => ENABLED (Read /\ Service /\ Next /\ Len(work'.readings) = Len(work.readings) + 1)
       /\ ~expired /\ work.class \in Deferred /\ Len(work.readings) \in 1..(Readers - 1) =>
            ENABLED (Yield /\ Next /\ work'.stage = "paused")
       /\ Len(work.readings) = Readers /\ ~Preempted /\ ready /\ ~Stale =>
            ENABLED (Seal /\ Service /\ Next /\ work'.stage = "sealed" /\ window' = "mutation")
  /\ work.stage = "paused" => ENABLED (Resume /\ Service /\ Next /\ work'.stage = "running")
  /\ work.stage \in {"running", "paused"} /\ (Stale \/ ~ready \/ Preempted) =>
       ENABLED (Discard /\ Service /\ Next /\ work' = W!None)
  /\ window = "mutation" => ENABLED (Publish /\ Service /\ Next /\ window' = "layout" /\ work' = W!None)
  /\ window = "layout" => ENABLED (Layout /\ Service /\ Next /\ window' \in {"passive","idle"})
  /\ window = "passive" => ENABLED (Passive /\ Service /\ Next /\ window' = "idle")
  /\ screen.id > painted /\ window \in {"idle", "passive"} => ENABLED (Paint /\ Next /\ painted' = screen.id)

====
