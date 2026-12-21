---- MODULE CompositionWork ----
EXTENDS Naturals, Sequences
CONSTANTS MaxInputs, DeferredClasses, ProviderClass
VARIABLES used, delivery, offered, served, live, visibleStore, ticket, commits,
          requests, acknowledged, value, calculations, observation,
          placed, kind, ctx, above, shown, earlier, reading, revised

ApplyId(ids, call) == Append(ids, call.id)
Q == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- ApplyId
S == INSTANCE UpdateQueueClassSelection WITH InitialValue <- <<>>, Apply <- ApplyId,
     reserved <- {}
N == INSTANCE ExternalStoreContract WITH Snapshots <- {"zero", "one"}, Subscriptions <- {"owner"}
J == INSTANCE ContextContract WITH MaxFibers <- 2, Contexts <- {"ctx"}, InitialContext <- "ctx",
     Values <- {0, 1}, DefaultValue <- 0
M == INSTANCE MemoContract
LanePolicy == INSTANCE JointLanePolicy

Sync == "sync"
Classes == {Sync} \cup DeferredClasses
ASSUME MaxInputs \in Nat /\ ProviderClass \in Classes /\ DeferredClasses \subseteq {"d", "linked"}

queue == <<requests, acknowledged, value, calculations>>
context == <<placed, kind, ctx, above, shown, earlier, reading, revised>>
cutState == <<ticket, served, visibleStore, commits>>
vars == <<used, delivery, offered, live, cutState, queue, context, observation>>

Empty == [cut |-> 0, root |-> "", links |-> {}, classes |-> {},
          served |-> [provider |-> 0, notice |-> 0, parent |-> 0],
          provider |-> 0, sample |-> "zero", work |-> {}, rendered |-> FALSE]
Init ==
  /\ Q!Init /\ J!Init /\ N!Init
  /\ used = 0 /\ delivery = "other"
  /\ live = "zero" /\ visibleStore = "zero" /\ commits = 0
  /\ ticket = Empty /\ served = Empty.served
  /\ offered = [provider |-> 0, token |-> 0, notice |-> 0, parent |-> 0]

Place ==
  /\ J!Place(<<"provider", "consumer">>, <<"ctx", "ctx">>, <<0, 1>>)
  /\ UNCHANGED <<used, delivery, offered, live, cutState, queue, observation>>

Input(deliveryKind) == /\ used < MaxInputs /\ used' = used + 1 /\ delivery' = deliveryKind
Submit(lane) ==
  /\ Input("other") /\ Q!Submit([id |-> used + 1], lane, {})
  /\ UNCHANGED <<offered, live, cutState, context, observation>>

OfferProvider(token) ==
  /\ Input("other")
  /\ offered' = [offered EXCEPT !.provider = @ + 1, !.token = token]
  /\ UNCHANGED <<live, cutState, queue, context, observation>>

OfferParent ==
  /\ Input("other")
  /\ offered' = [offered EXCEPT !.parent = @ + 1]
  /\ UNCHANGED <<live, cutState, queue, context, observation>>

WriteStore ==
  /\ Input("other")
  /\ ticket.root # Sync
  /\ live' = IF live = "zero" THEN "one" ELSE "zero"
  /\ UNCHANGED <<offered, cutState, queue, context, observation>>

Deliver(to) ==
  /\ Input(to)
  /\ IF to = "owner"
     THEN LET requested == visibleStore # live
          IN /\ N!Offer(N!Checking("notify", visibleStore, live, requested))
             /\ offered' = [offered EXCEPT !.notice = @ + (IF requested THEN 1 ELSE 0)]
     ELSE UNCHANGED <<offered, observation>>
  /\ UNCHANGED <<live, cutState, queue, context>>

Waiting == {i \in DOMAIN requests : requests[i].id \notin acknowledged}
QueueClasses == UNION {requests[i].classes : i \in Waiting}
Pending ==
  QueueClasses
  \cup (IF offered.provider > served.provider THEN {ProviderClass} ELSE {})
  \cup (IF offered.notice > served.notice \/ offered.parent > served.parent THEN {Sync} ELSE {})

FirstLane == "d"
WrappedFirstLane == "linked"
SecondLane == CHOOSE lane \in {"d", "linked"} : lane # FirstLane
Leaders(pending) == LanePolicy!Pick(pending, {}, FirstLane, SecondLane)
\* The original envelope is also checked through a local configuration
\* override. The default chooses through React's fixed lane order.
EnvelopeLeaders(pending) == IF Sync \in pending THEN {Sync} ELSE pending
RenderSets(pending, root) ==
  {LanePolicy!Expand({root}, linked) : linked \in {{}, pending \cap DeferredClasses}}

\* Reserve and seal in the same step. The caller can receive further inputs
\* after this point, but these cannot move the captured boundary.
Reserve(root, links, body) ==
  /\ ticket.cut = 0
  /\ root \in Leaders(Pending)
  /\ {root} \cup links \in RenderSets(Pending, root)
  /\ LET selected == {root} \cup links
         through == used + 1
         takeProvider == ProviderClass \in selected /\ offered.provider > served.provider
         nextProvider == IF takeProvider THEN offered.token ELSE shown[1]
         takeNotice == Sync \in selected /\ offered.notice > served.notice
         takeParent == Sync \in selected /\ offered.parent > served.parent
         hook == \E i \in Waiting : requests[i].id < through /\ requests[i].classes \cap selected # {}
         work == (IF hook THEN {"queue"} ELSE {})
                 \cup (IF nextProvider # shown[1] THEN {"context"} ELSE {})
                 \cup (IF takeNotice THEN {"store"} ELSE {})
     IN /\ (work # {} => body)
        /\ ticket' = [cut |-> through, root |-> root, links |-> links, classes |-> selected,
             served |-> [provider |-> IF takeProvider THEN offered.provider ELSE served.provider,
                         notice |-> IF takeNotice THEN offered.notice ELSE served.notice,
                         parent |-> IF takeParent THEN offered.parent ELSE served.parent],
             provider |-> nextProvider, sample |-> IF body THEN live ELSE visibleStore,
             work |-> work, rendered |-> body]
        /\ IF body THEN N!Offer(N!Reading(live, live)) ELSE UNCHANGED observation
  /\ UNCHANGED <<used, delivery, offered, served, live, visibleStore, commits, queue, context>>

\* This caller samples only on a body visit. The yielding path rechecks
\* that sample; the blocking path excludes writes between read and publish.
Resolve ==
  /\ ticket.cut > 0
  /\ ticket' = Empty
  /\ LET yieldingRead == ticket.root # Sync /\ ticket.rendered
         retry == yieldingRead /\ ticket.sample # live
     IN /\ IF yieldingRead
           THEN N!Offer(N!Reviewing({[before |-> ticket.sample, current |-> live]}, retry))
           ELSE UNCHANGED observation
        /\ IF retry
           THEN /\ offered' = [offered EXCEPT !.notice = @ + 1]
                /\ UNCHANGED <<queue, context, served, visibleStore, commits>>
           ELSE /\ Q!Publish(ticket.classes, ticket.cut, <<>>)
                /\ J!Publish(<<ticket.provider, 0>>)
                /\ visibleStore' = ticket.sample
                /\ served' = ticket.served
                /\ commits' = commits + 1
                /\ UNCHANGED offered
  /\ UNCHANGED <<used, delivery, live>>

ChooseCut == \E root \in Leaders(Pending) :
  \E classes \in RenderSets(Pending, root), body \in BOOLEAN :
    Reserve(root, classes \ {root}, body)

Next ==
  IF ~placed THEN Place
  ELSE \/ \E lane \in Classes : Submit(lane)
       \/ \E token \in {0, 1} : OfferProvider(token)
       \/ OfferParent \/ WriteStore
       \/ \E to \in {"owner", "other listener"} : Deliver(to)
       \/ ChooseCut \/ Resolve
Spec == Init /\ [][Next]_vars

Opening == ticket.cut = 0 /\ ticket'.cut > 0
Closing == ticket.cut > 0 /\ ticket'.cut = 0
Publishing == commits' # commits
TicketIsolation ==
  /\ (Opening \/ Closing => UNCHANGED used)
  /\ (ticket.cut > 0 /\ ~Closing => UNCHANGED ticket)

\* @ref LLP 0473#pinned-lanes
PinnedLaneTurns ==
  [][Opening => /\ ticket'.root \in Leaders(Pending)
                /\ ticket'.classes \in RenderSets(Pending, ticket'.root)]_vars

CapturedProvider(selected) == IF ProviderClass \in selected /\ served.provider < offered.provider
                              THEN offered.token ELSE shown[1]
CapturedNotice(selected) == IF Sync \in selected THEN offered.notice ELSE served.notice

ExpectedQueue(t) ==
  SelectSeq(requests, LAMBDA entry: entry.id \in acknowledged \/
    (entry.id < t.cut /\ entry.classes \cap t.classes # {}))

\* @ref LLP 0473#b1
ContextStoreFrame ==
  [][ /\ TicketIsolation
      /\ (Publishing =>
             /\ Closing /\ commits' = commits + 1
             /\ reading'[2] = ticket.provider /\ visibleStore' = ticket.sample
             /\ (~ticket.rendered => visibleStore' = visibleStore)
             /\ (ticket.rendered => visibleStore' = live))
      /\ (~Publishing => UNCHANGED visibleStore)
      /\ (~Publishing /\ placed => UNCHANGED context)
      /\ (Closing /\ ticket.root # Sync /\ ticket.rendered =>
            LET retry == ticket.sample # live
            IN /\ observation' = N!Reviewing({[before |-> ticket.sample, current |-> live]}, retry)
               /\ Publishing = ~retry)
      /\ (Closing /\ ~Publishing =>
            /\ ticket.root # Sync /\ ticket.rendered /\ ticket.sample # live
            /\ UNCHANGED <<queue, served>>)
    ]_vars

\* @ref LLP 0473#b2
ContextQueueFrame ==
  [][ /\ TicketIsolation
      /\ (Opening =>
             /\ ticket'.cut = used + 1
             /\ S!AdmissibleSelection(Pending, {ticket'.root}, ticket'.links)
             /\ ticket'.classes = {ticket'.root} \cup ticket'.links
             /\ ticket'.served.parent = (IF Sync \in ticket'.classes THEN offered.parent ELSE served.parent)
             /\ ticket'.provider = CapturedProvider(ticket'.classes)
             /\ ticket'.served.provider = (IF ProviderClass \in ticket'.classes
                                          THEN offered.provider ELSE served.provider)
             /\ (ticket'.provider # shown[1] => ticket'.rendered))
      /\ (Publishing =>
            LET expected == ExpectedQueue(ticket)
            IN /\ acknowledged' = Q!Ids(expected)
               /\ value' = [i \in DOMAIN expected |-> expected[i].id]
               /\ revised'[2] = (ticket.provider # shown[1])
               /\ reading'[2] = ticket.provider
               /\ served'.parent = ticket.served.parent
               /\ served'.provider = ticket.served.provider)
    ]_vars

\* @ref LLP 0473#b3
StoreMemoCut ==
  [][Opening =>
       /\ ticket'.served.notice = CapturedNotice(ticket'.classes)
       /\ ("store" \in ticket'.work) = (ticket'.served.notice > served.notice)
       /\ ("store" \in ticket'.work => ticket'.rendered)
       /\ IF ticket'.rendered
          THEN observation' = N!Reading(live, live) /\ ticket'.sample = live
          ELSE UNCHANGED observation /\ ticket'.sample = visibleStore
    ]_vars

\* @ref LLP 0473#b4
QueueMemoCut ==
  [][Opening =>
       LET expected == ExpectedQueue(ticket')
           hook == Q!Ids(expected) \ acknowledged # {}
           contextWork == CapturedProvider(ticket'.classes) # shown[1]
           storeWork == CapturedNotice(ticket'.classes) > served.notice
           props == [label |-> 0]
       IN /\ ("queue" \in ticket'.work) = hook
          /\ ticket'.work = ((IF hook THEN {"queue"} ELSE {})
                             \cup (IF contextWork THEN {"context"} ELSE {})
                             \cup (IF storeWork THEN {"store"} ELSE {}))
          /\ M!Props(props, props, "same-ref", "same-ref",
                     hook \/ contextWork \/ storeWork, ticket'.rendered, props)
    ]_vars

\* @ref LLP 0473#b5
NoticeRouting ==
  [][ /\ (used' > used =>
            IF delivery' = "owner"
            THEN /\ UNCHANGED queue
                 /\ observation' = N!Checking("notify", visibleStore, live, live # visibleStore)
                 /\ offered'.notice = offered.notice + (IF live # visibleStore THEN 1 ELSE 0)
            ELSE /\ offered'.notice = offered.notice
                 /\ (delivery' = "other listener" => UNCHANGED <<observation, queue, offered>>))
      /\ (Closing =>
            IF Publishing
            THEN /\ UNCHANGED offered
                 /\ served'.notice = ticket.served.notice
            ELSE /\ offered'.notice = offered.notice + 1
                 /\ UNCHANGED <<served, queue>>)
    ]_vars

\* Require each actor to remain available even with a sealed ticket.
\* Observable changes distinguish the selected input from idle turns.
InputsOffered ==
  placed /\ used < MaxInputs =>
    /\ \A lane \in Classes :
         ENABLED (Submit(lane) /\ Next /\ used' = used + 1 /\
                  requests' = Append(requests, Q!Entry([id |-> used + 1], <<>>, {lane})))
    /\ \A token \in {0, 1} :
         ENABLED (OfferProvider(token) /\ Next /\ used' = used + 1 /\
                  offered'.provider = offered.provider + 1 /\ offered'.token = token)
    /\ ENABLED (OfferParent /\ Next /\ used' = used + 1 /\ offered'.parent = offered.parent + 1)
    /\ \A recipient \in {"owner", "other listener"} :
         ENABLED (Deliver(recipient) /\ Next /\ used' = used + 1 /\ delivery' = recipient)
    /\ (ENABLED (WriteStore /\ Next /\ used' = used + 1 /\ live' # live)) = (ticket.root # Sync)

\* @ref LLP 0473#b6
EnabledTurns ==
  LET expected == {lane \in Classes :
         \/ lane = ProviderClass /\ offered.provider > served.provider
         \/ lane = Sync /\ (offered.notice > served.notice \/ offered.parent > served.parent)
         \/ \E i \in DOMAIN requests :
              requests[i].id \notin acknowledged /\ lane \in requests[i].classes}
  IN /\ InputsOffered
     /\ Pending = expected
     /\ IF ~placed THEN ENABLED (Next /\ placed')
        ELSE IF ticket.cut > 0 THEN ENABLED (Next /\ Closing /\ UNCHANGED used)
        ELSE \A root \in Leaders(expected) :
          \A classes \in RenderSets(expected, root) :
            ENABLED (Next /\ Opening /\ ticket'.root = root /\ ticket'.classes = classes)

\* @ref LLP 0473#b6
BailoutOffered ==
  placed /\ ticket.cut = 0 /\ offered.parent > served.parent /\
  offered.notice = served.notice /\ Sync \notin QueueClasses /\
  (ProviderClass # Sync \/ offered.token = shown[1] \/ offered.provider = served.provider)
  => ENABLED (Next /\ Opening /\ ticket'.root = Sync /\ ~ticket'.rendered)
====
