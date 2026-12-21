---- MODULE CompositionIdentity ----
EXTENDS Naturals, Sequences, FiniteSets, TLC
CONSTANT Width
ASSUME Width >= 2

VARIABLES requests, visible, attached, phase, callbacks, painted, retired,
          screen, work, wakes, lastPub, lastWake
root == <<requests, visible, attached, phase, callbacks, painted, retired>>
vars == <<root, screen, work, wakes, lastPub, lastWake>>

R == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0
T == INSTANCE RootTreeBoundary WITH store <- 0, ready <- TRUE
H == INSTANCE LifetimeEnvironment
C == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {}, MaxChildren <- 0,
                                          observation <- 0
A == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {},
                                    observation <- 0
S == INSTANCE SuspenseContract WITH Identities <- {}, observation <- 0
V == INSTANCE SuspenseTransitionsContract WITH visible <- 0

NoOwner == <<0, 0>>
EmptyScreen == [owner |-> NoOwner, modes |-> <<"hidden">>, view |-> "empty",
                identity |-> 0, value |-> 0, pending |-> FALSE]
Work(status, owner, source) == [status |-> status, owner |-> owner, source |-> source]
Wake(number, owner, key) == [number |-> number, owner |-> owner, key |-> key]

Scope(epoch, key, kind) == <<<<epoch, key>>, kind>>
Descriptions(epoch, key, rotate, reverse) ==
  LET entries == <<Scope(epoch, key, "boundary")>> \o
                   [i \in 1..(Width-1) |-> Scope(epoch, ToString(i), "peer")]
  IN IF reverse THEN [i \in 1..Width |-> entries[Width+1-i]]
     ELSE IF rotate THEN Tail(entries) \o <<Head(entries)>> ELSE entries

\* Mount A, hide/reorder, replace with B, protect B during a transition,
\* return to a fresh A, then replace the parent with the same child keys.
Input(i, reverse) ==
  LET epoch == IF i = 6 THEN 2 ELSE 1
      key == IF i \in {3,4} THEN "B" ELSE "A"
      modes == IF i \in {2,4,5} THEN <<"visible", "hidden">> ELSE <<"visible">>
      kind == IF i \in {4,5} THEN "transition" ELSE "urgent"
  IN [epoch |-> epoch, key |-> key, modes |-> modes, kind |-> kind,
      blocked |-> i \in {2,4,5}, payload |-> 10+i, context |-> i,
      children |-> Descriptions(epoch, key, i \in {2,4,5}, reverse)]

Focus(children) == CHOOSE c \in R!Members(children) : c[1][2] = "boundary"
Owner(frame) == IF frame.id = 0 THEN NoOwner ELSE Focus(frame.children)[2]
Epoch(frame) == IF frame.id = 0 THEN 1 ELSE Focus(frame.children)[1][1][1]
Key(frame) == Focus(frame.children)[1][1][2]
Ordinal(name) == (name[1]-1)*Width + name[2]
Primary(owner) == IF owner = NoOwner THEN 0 ELSE Ordinal(owner)
AsSuspense(s) == [view |-> s.view, identity |-> s.identity]
AsTransition(s) == V!Frame(s.view, s.identity, s.value, s.pending, 0, 10, 10, FALSE)

Init ==
  /\ R!Init
  /\ screen = EmptyScreen
  /\ work = Work("done", NoOwner, 0)
  /\ wakes = {}
  /\ lastPub = [before |-> R!Empty, oldScreen |-> EmptyScreen, oldRetired |-> {},
                 number |-> 0, source |-> 0, complete |-> FALSE,
                 transitionBefore |-> AsTransition(EmptyScreen), began |-> <<>>, ended |-> <<>>]
  /\ lastWake = [ticket |-> Wake(0, NoOwner, ""), latest |-> 0, from |-> work, result |-> work]

Latest == Len(requests)
Settled == phase = "settled" /\ painted = visible.id
Submit(reverse) ==
  /\ Latest < 6
  /\ Settled
  /\ work.status \in {"done", "waiting", "ready"}
  /\ R!Request(Input(Latest+1, reverse))
  /\ work' = Work("offered", NoOwner, 0)
  /\ UNCHANGED <<screen, wakes, lastPub, lastWake>>

Log(kind, owner) == <<[kind |-> kind, owner |-> owner]>>
ActivityLogs(before, after) ==
  LET same == before.owner = after.owner
      wasShown == A!Visible(before.modes)
      nowShown == A!Visible(after.modes)
      remove == A!Lifecycle(wasShown, same /\ nowShown) = <<"cleanup">>
      install == A!Lifecycle(same /\ wasShown, nowShown) = <<"setup">>
      clean == IF remove THEN Log("layout-clean", before.owner) ELSE <<>>
      setup == IF install THEN Log("layout-setup", after.owner) ELSE <<>>
      passive == (IF remove THEN Log("passive-clean", before.owner) ELSE <<>>) \o
                 (IF install THEN Log("passive-setup", after.owner) ELSE <<>>)
  IN [clean |-> clean, setup |-> setup, passive |-> passive]

Base(owner) == IF screen.owner = owner THEN screen ELSE EmptyScreen
Draw(d, owner, complete) ==
  LET before == Base(owner)
  IN [owner |-> owner, modes |-> d.modes,
      view |-> IF complete THEN "content" ELSE "fallback",
      identity |-> IF complete THEN Primary(owner) ELSE before.identity,
      value |-> IF complete THEN d.payload ELSE before.value, pending |-> ~complete]

Publish(d, children, owner, complete, source) ==
  LET next == Draw(d, owner, complete)
      log == ActivityLogs(screen, next)
      frame == [id |-> visible.id+1, applied |-> visible.applied \cup {Latest},
                children |-> children, context |-> d.context,
                contextReads |-> T!Reads(d.context), storeReads |-> T!Reads(0)]
  IN /\ R!Publication(frame, log.clean)
     /\ screen' = next
     /\ lastPub' = [before |-> visible, oldScreen |-> screen, oldRetired |-> retired,
                    number |-> Latest, source |-> source, complete |-> complete,
                    transitionBefore |-> AsTransition(Base(owner)),
                    began |-> T!Fresh(visible.children, children),
                    ended |-> T!Retired(visible.children, children)]

Process ==
  /\ Settled
  /\ work.status \in {"offered", "ready"}
  /\ LET d == requests[Latest]
         children == T!Reconcile(visible.children, d.children, Latest)
         owner == Focus(children)[2]
         complete == work.status = "ready" \/ ~d.blocked
         source == IF work.status = "ready" THEN work.source
                   ELSE IF d.blocked THEN 0 ELSE Latest
         protect == ~complete /\ d.kind = "transition" /\ Base(owner).view = "content"
     IN /\ IF protect THEN UNCHANGED <<root, screen, lastPub>>
            ELSE Publish(d, children, owner, complete, source)
        /\ work' = IF complete THEN Work("done", owner, source) ELSE Work("waiting", owner, 0)
        /\ wakes' = IF complete THEN wakes ELSE wakes \cup {Wake(Latest, owner, d.key)}
  /\ UNCHANGED lastWake

Matches(w, current, number) ==
  /\ current.status = "waiting"
  /\ w.number = number
  /\ w.owner = current.owner

Receive(w) ==
  LET credited == Matches(w, work, Latest)
      next == IF credited THEN Work("ready", work.owner, w.number) ELSE work
  IN /\ work' = next
     /\ wakes' = wakes \ {w}
     /\ lastWake' = [ticket |-> w, latest |-> Latest, from |-> work, result |-> next]
     /\ UNCHANGED <<root, screen, lastPub>>

Network == \E w \in wakes : Receive(w)

CommitTail ==
  /\ LET log == ActivityLogs(lastPub.oldScreen, screen)
     IN \/ R!Layout(log.setup, log.passive # <<>>)
        \/ R!Passive(log.passive)
  /\ UNCHANGED <<screen, work, wakes, lastPub, lastWake>>
Paint == R!Paint /\ UNCHANGED <<screen, work, wakes, lastPub, lastWake>>
Host == Process \/ (visible.id > 0 /\ CommitTail) \/ Paint
Orders == IF Latest = 1 /\ Width > 2 THEN BOOLEAN ELSE {FALSE}
Next == (\E reverse \in Orders : Submit(reverse)) \/ Host \/ Network
Spec == Init /\ [][Next]_vars /\ WF_vars(Host) /\ WF_vars(Network)

\* Decode the namespaced root list back to one ordered parent-local list.
LocalDescription(child) == <<child[1][1][2], child[1][2]>>
Local(frame) == [i \in DOMAIN frame.children |->
                  <<LocalDescription(frame.children[i]), frame.children[i][2]>>]
HistoryFrame(frame) ==
  H!Frame(Epoch(frame), "root", FALSE,
    [i \in DOMAIN frame.children |-> LET c == frame.children[i] IN
      H!Child(H!Key(c[1][1][2]), c[1][2], Ordinal(c[2]))])
LocalRequest(d) == [i \in DOMAIN d.children |-> <<d.children[i][1][2], d.children[i][2]>>]
Ordinals(names) == {Ordinal(n) : n \in names}
Current == requests[lastPub.number]
Previous == lastPub.before
KeptOwner == Owner(Previous) = Owner(visible)
PreviousScreen == IF KeptOwner THEN lastPub.oldScreen ELSE EmptyScreen
ReadyEvidence == lastPub.source = lastPub.number

\* @ref LLP 0465#b1
ActivityChildren ==
  IF visible.id = 0 THEN screen = EmptyScreen
  ELSE /\ A!Display(screen.modes, A!Visible(Current.modes))
       /\ screen.owner = Owner(visible)
       /\ (Previous.id # 0 /\ Epoch(Previous) = Epoch(visible) =>
            A!Lifetime(Key(Previous), Key(visible), Owner(Previous), Owner(visible), lastPub.oldRetired))
       /\ Owner(visible) \notin retired

\* @ref LLP 0465#b2
ActivityRoot ==
  IF visible.id = 0 THEN TRUE
  ELSE LET before == lastPub.oldScreen
           same == KeptOwner
           clean == A!Visible(before.modes) /\ (~same \/ ~A!Visible(Current.modes))
           setup == A!Visible(Current.modes) /\ (~same \/ ~A!Visible(before.modes))
           mutation == IF clean THEN Log("layout-clean", Owner(Previous)) ELSE <<>>
           layout == IF setup THEN Log("layout-setup", Owner(visible)) ELSE <<>>
           passive == (IF clean THEN Log("passive-clean", Owner(Previous)) ELSE <<>>) \o
                      (IF setup THEN Log("passive-setup", Owner(visible)) ELSE <<>>)
       IN /\ screen.modes = Current.modes
          /\ callbacks = (mutation \o (IF phase = "layout" THEN <<>> ELSE layout)
                                   \o (IF phase = "settled" THEN passive ELSE <<>>))
          /\ (phase = "passive" => passive # <<>>)
          /\ attached = IF phase = "layout" THEN R!Names(Previous.children) \cap R!Names(visible.children)
                         ELSE R!Names(visible.children)
          /\ (phase = "layout" => painted < visible.id)

\* @ref LLP 0465#b3 @invariant INV-COMPOSITION-IDENTITY-RETIREMENT
ChildrenRoot ==
  IF visible.id = 0 THEN TRUE
  ELSE LET before == Local(Previous)
           after == Local(visible)
           wanted == LocalRequest(Current)
       IN /\ Epoch(visible) = Current.epoch
          /\ C!Descriptions(after) = wanted
          /\ IF Epoch(Previous) = Epoch(visible)
             THEN C!Allows(C!Event(before, wanted, after, lastPub.began, lastPub.ended))
             ELSE /\ C!Allows(C!Event(before, <<>>, <<>>, <<>>, lastPub.ended))
                  /\ C!Allows(C!Event(<<>>, wanted, after, lastPub.began, <<>>))
          /\ H!Step(HistoryFrame(Previous), HistoryFrame(visible), Ordinals(lastPub.oldRetired))
          /\ retired = lastPub.oldRetired \cup C!Members(lastPub.ended)
          /\ R!Names(visible.children) \cap retired = {}
          /\ visible.id = Previous.id+1
          /\ visible.applied = Previous.applied \cup {lastPub.number}
          /\ R!Consistent(visible)

\* @ref LLP 0465#b4
ChildrenSuspense ==
  /\ IF visible.id = 0 THEN TRUE
     ELSE /\ (screen.identity # 0 => screen.identity = Primary(Owner(visible)))
          /\ screen.identity \notin Ordinals(retired)
  /\ IF lastWake.ticket.number = 0 THEN TRUE
     ELSE LET w == lastWake.ticket
              old == lastWake.from
          IN IF w.number = lastWake.latest /\ w.owner = old.owner /\ old.status = "waiting"
             THEN lastWake.result = Work("ready", old.owner, w.number)
             ELSE lastWake.result = old

\* @ref LLP 0465#b5
ChildrenTransitions ==
  IF visible.id = 0 THEN TRUE
  ELSE /\ lastPub.transitionBefore = AsTransition(PreviousScreen)
       /\ V!Allows(lastPub.transitionBefore, AsTransition(screen), Current.kind, lastPub.complete)

\* @ref LLP 0465#b6
RootSuspense ==
  IF visible.id = 0 THEN TRUE
  ELSE /\ screen.owner = Owner(visible)
       /\ screen.view = (IF lastPub.complete THEN "content" ELSE "fallback")
       /\ (lastPub.complete => ReadyEvidence /\ screen.identity = Primary(Owner(visible)))
       /\ S!Allows(S!Event(screen.view, AsSuspense(PreviousScreen), AsSuspense(screen),
                           ReadyEvidence, Primary(Owner(visible))))

\* @ref LLP 0465#b7
RootTransitions ==
  IF visible.id = 0 THEN TRUE
  ELSE /\ screen.pending = ~lastPub.complete
       /\ IF lastPub.complete THEN ReadyEvidence /\ screen.value = Current.payload
          ELSE /\ lastPub.source = 0
               /\ screen.value = PreviousScreen.value
               /\ (PreviousScreen.view = "content" => Current.kind = "urgent")

\* Reconstruct the six input rows independently of Input and Descriptions.
\* At width two the rotation and reversal coincide.
EligibleOrders == IF Width = 2 \/ Latest # 1 THEN {FALSE} ELSE BOOLEAN
ExpectedOffer(reverse) ==
  LET i == Latest + 1
      epoch == IF i <= 5 THEN 1 ELSE 2
      key == <<"A", "A", "B", "B", "A", "A">>[i]
      hidden == i \in {2,4,5}
      first == <<<<epoch, key>>, "boundary">>
      peer(j) == <<<<epoch, ToString(j)>>, "peer">>
      children == [j \in 1..Width |->
                    IF reverse THEN IF j = Width THEN first ELSE peer(Width-j)
                    ELSE IF hidden THEN IF j = Width THEN first ELSE peer(j)
                    ELSE IF j = 1 THEN first ELSE peer(j-1)]
  IN [epoch |-> epoch, key |-> key, modes |-> IF hidden THEN <<"visible", "hidden">> ELSE <<"visible">>,
      kind |-> IF i \in {4,5} THEN "transition" ELSE "urgent",
      blocked |-> hidden, payload |-> 10+i, context |-> i, children |-> children]

\* Check processing from the pre-turn offer or delivered credit. Of the
\* three blocking offers, only 4 protects already visible content.
ProcessFrame ==
  /\ phase = "settled" /\ painted = visible.id
  /\ work.status \in {"offered", "ready"}
  /\ UNCHANGED <<requests, lastWake>>
  /\ LET wait == work.status = "offered" /\ Latest \in {2,4,5}
         hold == wait /\ Latest = 4
         owner == IF hold THEN screen.owner ELSE Owner(visible')
     IN /\ IF hold THEN UNCHANGED <<root, screen, lastPub>>
           ELSE /\ visible' # visible
                /\ lastPub'.number = Latest /\ lastPub'.complete = ~wait
                /\ lastPub'.before = visible /\ lastPub'.oldScreen = screen
                /\ lastPub'.oldRetired = retired
                /\ visible'.storeReads = <<0, 0>>
        /\ IF wait
           THEN /\ work' = [status |-> "waiting", owner |-> owner, source |-> 0]
                /\ wakes' = wakes \cup {[number |-> Latest, owner |-> owner, key |-> requests[Latest].key]}
           ELSE /\ work' = [status |-> "done", owner |-> owner, source |-> Latest]
                /\ UNCHANGED wakes
                /\ (work.status = "ready" =>
                      work.source = Latest /\ work.owner = owner)

\* @ref LLP 0465#b8
AtomicFrames ==
  [][ /\ IF requests' # requests
         THEN /\ phase = "settled" /\ painted = visible.id
              /\ work.status \in {"done", "waiting", "ready"}
              /\ Latest < 6
              /\ \E order \in EligibleOrders : requests' = Append(requests, ExpectedOffer(order))
              /\ work' = [status |-> "offered", owner |-> NoOwner, source |-> 0]
              /\ UNCHANGED <<wakes, lastWake, visible, attached, phase, callbacks, painted>>
         ELSE IF wakes \ wakes' # {}
              THEN UNCHANGED <<root, screen, lastPub>>
              ELSE IF work' # work \/ visible' # visible
                   THEN ProcessFrame
                   ELSE UNCHANGED <<wakes, lastWake>>
      /\ (visible' = visible => UNCHANGED <<screen, retired, lastPub>>)
      /\ (visible' # visible => phase' = "layout" /\ lastPub' # lastPub)
      /\ (wakes \ wakes' # {} =>
            \E w \in wakes :
              /\ wakes' = wakes \ {w}
              /\ lastWake'.ticket = w
              /\ lastWake'.latest = Latest /\ lastWake'.from = work
              /\ lastWake'.result = work'
              /\ work' = IF work.status = "waiting" /\ w.number = Latest /\ w.owner = work.owner
                         THEN [status |-> "ready", owner |-> work.owner, source |-> w.number]
                         ELSE work)
      /\ (lastWake' # lastWake =>
            UNCHANGED <<root, screen, lastPub>> /\
            S!Allows(S!Event("settle", AsSuspense(screen), AsSuspense(screen),
                             FALSE, screen.identity)))
      /\ (work.status = "offered" /\ work'.status = "waiting" /\
          requests[Latest].kind = "transition" /\ work'.owner = screen.owner /\ screen.view = "content"
          => UNCHANGED <<root, screen, lastPub>>)
    ]_vars

Drained == Settled /\ work.status = "done" /\ wakes = {}
\* @ref LLP 0465#b9
ServiceEnabled ==
  /\ (Drained \/ ENABLED ((Host \/ Network) /\ Next))
  /\ (Settled /\ Latest < 6 /\ work.status \in {"done", "waiting", "ready"} =>
       \A order \in EligibleOrders :
         ENABLED (Submit(order) /\ Next /\ requests' = Append(requests, ExpectedOffer(order)) /\ work'.status = "offered"))
  /\ (Settled /\ work.status \in {"offered", "ready"} => ENABLED (Process /\ Host /\ Next /\ work'.status # work.status))
  /\ (phase \in {"layout", "passive"} => ENABLED (CommitTail /\ Host /\ Next /\ phase' # phase))
  /\ (phase \in {"settled", "passive"} /\ painted < visible.id => ENABLED (Paint /\ Host /\ Next /\ painted' = visible.id))
  /\ \A w \in wakes : ENABLED (Receive(w) /\ Network /\ Next /\ w \notin wakes')

\* @ref LLP 0465#b9
Drains == <>[]Drained
====
