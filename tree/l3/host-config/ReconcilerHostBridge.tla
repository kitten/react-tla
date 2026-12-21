---- MODULE ReconcilerHostBridge ----
\* @ref LLP 0070#b5
\* Bridges L2 ReconcilerContract and L1 RenderCommitContract to L3
\* HostConfigContract and concrete L3/L4 renderer contracts (NoopContract,
\* TestHostContract, DOMHostContract in mutation mode; NoopContract and
\* FabricSurfaceContract in persistence mode) without changing any existing model.
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Mode, MaxCommits
ASSUME Mode \in {"mutation", "persistence"} /\ MaxCommits \in Nat \ {0}

VARIABLES requests, visible, attached, phase, callbacks, painted, retired
VARIABLES screen, ticket, window, events
VARIABLES host, noopHost, testHost, domHost, fabricRevs, fabricMounted
VARIABLES hasPending, targetChildren, targetCtx, nextGen, insertPos, appendPos,
          discarded, commits

UnusedCalls == 0
LOCAL TLCValues == INSTANCE TLC
Tok(n) == TLCValues!ToString(n)
AllTokens == {Tok(n) : n \in 1..(2 * MaxCommits)}

RC == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0
C == INSTANCE RenderCommitContract
H == INSTANCE HostConfigContract WITH Modes <- {}, Objects <- {}, Values <- {}, MaxCalls <- 0,
                                      mode <- Mode, host <- host, calls <- UnusedCalls
N == INSTANCE NoopContract WITH Modes <- {}, Objects <- {}, Values <- {}, MaxCalls <- 0,
                                mode <- Mode, host <- noopHost, calls <- UnusedCalls
TH == INSTANCE TestHostContract WITH Objects <- {}, Values <- {}, MaxCalls <- 0,
                                     host <- testHost, calls <- UnusedCalls
DH == INSTANCE DOMHostContract WITH Objects <- {}, Values <- {}, MaxCalls <- 0,
                                    host <- domHost, calls <- UnusedCalls
FS == INSTANCE FabricSurfaceContract WITH Tags <- AllTokens

rcv == <<requests, visible, attached, phase, callbacks, painted, retired>>
rv == <<screen, ticket, window, events, painted>>
hv == <<host, noopHost, testHost, domHost, fabricRevs, fabricMounted>>
bv == <<hasPending, targetChildren, targetCtx, nextGen, insertPos, appendPos, discarded, commits>>
vars == <<requests, visible, attached, phase, callbacks, painted, retired,
          screen, ticket, window, events, hv, bv>>

RECURSIVE ReconcileRec(_, _, _)
ReconcileRec(cur, req, gen) ==
  IF Len(req) = 0 THEN [children |-> <<>>, nextGen |-> gen]
  ELSE LET d == Head(req)
           matched == {i \in DOMAIN cur : cur[i][1] = d}
           tok == IF matched # {} THEN cur[CHOOSE i \in matched : TRUE][2] ELSE Tok(gen)
           gen1 == IF matched # {} THEN gen ELSE gen + 1
           rest == ReconcileRec(cur, Tail(req), gen1)
       IN [children |-> <<<<d, tok>>>> \o rest.children, nextGen |-> rest.nextGen]

TokensOf(children) == [i \in DOMAIN children |-> children[i][2]]
TokenSet(children) == {children[i][2] : i \in DOMAIN children}
VisibleTokens == TokensOf(visible.children)
TargetTokens == TokensOf(targetChildren)

Inputs == {
  [context |-> 1, children |-> <<<<"a", "item">>>>],
  [context |-> 2, children |-> <<<<"b", "item">>, <<"a", "item">>>>],
  [context |-> 3, children |-> <<<<"a", "alt">>>>],
  [context |-> 4, children |-> <<>>]
}

ValOf(d) == d[1]

Unallocated == {i \in DOMAIN targetChildren : targetChildren[i][2] \notin H!Known(host)}
UnfinishedDom == {i \in DOMAIN targetChildren :
                   targetChildren[i][2] \in DH!Known(domHost) /\
                   targetChildren[i][2] \notin domHost.finished}
ToRemove == {x \in H!Live(host) : x \notin TokenSet(targetChildren)}

Init ==
  /\ RC!Init
  /\ C!Init
  /\ host = H!Start
  /\ noopHost = N!Start
  /\ testHost = TH!Start
  /\ domHost = DH!Start
  /\ fabricRevs = <<>>
  /\ fabricMounted = <<>>
  /\ hasPending = FALSE
  /\ targetChildren = <<>>
  /\ targetCtx = 0
  /\ nextGen = 1
  /\ insertPos = 1
  /\ appendPos = 1
  /\ discarded = FALSE
  /\ commits = 0

Submit(req) ==
  /\ ~hasPending /\ window = "idle" /\ phase = "settled" /\ commits < MaxCommits
  /\ req \in Inputs
  /\ LET rec == ReconcileRec(visible.children, req.children, nextGen)
     IN /\ RC!Request(req)
        /\ hasPending' = TRUE
        /\ targetChildren' = rec.children
        /\ targetCtx' = req.context
        /\ nextGen' = rec.nextGen
        /\ insertPos' = 1
        /\ appendPos' = 1
        /\ discarded' = FALSE
  /\ UNCHANGED <<rv, hv, commits>>

AllocateHost ==
  /\ hasPending /\ ~host.open /\ Unallocated # {}
  /\ LET i == CHOOSE k \in Unallocated : \A j \in Unallocated : k <= j
         tok == targetChildren[i][2]
         val == ValOf(targetChildren[i][1])
     IN /\ H!Offer(Mode, host, H!Call("create", tok, val, <<>>), host')
        /\ N!Offer(Mode, noopHost, N!Call("create", tok, "", "", val, <<>>), noopHost')
        /\ IF Mode = "mutation" THEN
             /\ TH!Offer(testHost, TH!Create(tok, "element", "box", val), testHost')
             /\ DH!Offer(domHost, DH!Create(tok, "element", "box", ""), domHost')
           ELSE UNCHANGED <<testHost, domHost>>
  /\ UNCHANGED <<rcv, screen, ticket, window, events, fabricRevs, fabricMounted, bv>>

FinalizeDomHost ==
  /\ Mode = "mutation" /\ hasPending /\ ~host.open /\ Unallocated = {} /\ UnfinishedDom # {}
  /\ LET i == CHOOSE k \in UnfinishedDom : \A j \in UnfinishedDom : k <= j
         tok == targetChildren[i][2]
         val == ValOf(targetChildren[i][1])
     IN DH!Offer(domHost, DH!Surface("finish", tok, "", val, "", FALSE), domHost')
  /\ UNCHANGED <<rcv, screen, ticket, window, events, host, noopHost, testHost,
                 fabricRevs, fabricMounted, bv>>

StartPersistenceSet ==
  /\ Mode = "persistence" /\ hasPending /\ ~host.open /\ Unallocated = {}
  /\ noopHost.stage = "none"
  /\ N!Offer("persistence", noopHost, N!C("set"), noopHost')
  /\ appendPos' = 1
  /\ UNCHANGED <<rcv, screen, ticket, window, events, host, testHost, domHost,
                 fabricRevs, fabricMounted, hasPending, targetChildren, targetCtx,
                 nextGen, insertPos, discarded, commits>>

AppendPersistenceChild ==
  /\ Mode = "persistence" /\ hasPending /\ ~host.open /\ noopHost.stage = "building"
  /\ appendPos <= Len(TargetTokens)
  /\ N!Offer("persistence", noopHost, N!Call("append", TargetTokens[appendPos], "", "", "", <<>>), noopHost')
  /\ appendPos' = appendPos + 1
  /\ UNCHANGED <<rcv, screen, ticket, window, events, host, testHost, domHost,
                 fabricRevs, fabricMounted, hasPending, targetChildren, targetCtx,
                 nextGen, insertPos, discarded, commits>>

SealPersistenceCandidate ==
  /\ Mode = "persistence" /\ hasPending /\ ~host.open /\ noopHost.stage = "building"
  /\ appendPos = Len(TargetTokens) + 1
  /\ N!Offer("persistence", noopHost, N!C("seal"), noopHost')
  /\ H!Offer("persistence", host, H!Call("seal", "", "", TargetTokens), host')
  /\ UNCHANGED <<rcv, screen, ticket, window, events, testHost, domHost,
                 fabricRevs, fabricMounted, bv>>

DiscardPersistenceCandidate ==
  /\ Mode = "persistence" /\ hasPending /\ ~host.open /\ noopHost.stage = "sealed"
  /\ ~discarded
  /\ N!Offer("persistence", noopHost, N!C("discard"), noopHost')
  /\ H!Offer("persistence", host, H!Call("discard", "", "", <<>>), host')
  /\ appendPos' = 1 /\ discarded' = TRUE
  /\ UNCHANGED <<rcv, screen, ticket, window, events, testHost, domHost,
                 fabricRevs, fabricMounted, hasPending, targetChildren, targetCtx,
                 nextGen, insertPos, commits>>

ReadyToCommit ==
  /\ hasPending /\ window = "idle" /\ phase = "settled" /\ Unallocated = {}
  /\ (Mode = "mutation" => UnfinishedDom = {})
  /\ (Mode = "persistence" => host.stage = "sealed" /\ noopHost.stage = "sealed")

BeginCommit ==
  /\ ReadyToCommit
  /\ C!Begin([id |-> screen.id + 1, values |-> <<TargetTokens>>])
  /\ H!Offer(Mode, host, H!Call("prepare", "", "", <<>>), host')
  /\ N!Offer(Mode, noopHost, N!C("prepare"), noopHost')
  /\ IF Mode = "mutation" THEN
       /\ TH!Offer(testHost, TH!Control("prepare"), testHost')
       /\ DH!Offer(domHost, DH!Control("prepare"), domHost')
     ELSE UNCHANGED <<testHost, domHost>>
  /\ UNCHANGED <<requests, visible, attached, phase, callbacks, retired,
                 fabricRevs, fabricMounted, bv>>

MutateRemove ==
  /\ Mode = "mutation" /\ window = "mutation" /\ host.open /\ ToRemove # {}
  /\ LET tok == CHOOSE x \in ToRemove : TRUE
     IN /\ H!Offer("mutation", host, H!Call("remove", tok, "", <<>>), host')
        /\ N!Offer("mutation", noopHost, N!Call("remove", tok, "", "", "", <<>>), noopHost')
        /\ TH!Offer(testHost, TH!Edge("remove", tok, "", ""), testHost')
        /\ DH!Offer(domHost, DH!Edge("remove", tok, "", ""), domHost')
  /\ UNCHANGED <<rcv, screen, ticket, window, events, fabricRevs, fabricMounted, bv>>

MutateInsert ==
  /\ Mode = "mutation" /\ window = "mutation" /\ host.open /\ ToRemove = {}
  /\ insertPos <= Len(TargetTokens)
  /\ LET tok == TargetTokens[insertPos]
     IN /\ H!Offer("mutation", host, H!Call("insert", tok, "", <<>>), host')
        /\ N!Offer("mutation", noopHost, N!Call("insert", tok, "", "", "", <<>>), noopHost')
        /\ TH!Offer(testHost, TH!Edge("insert", tok, "", ""), testHost')
        /\ DH!Offer(domHost, DH!Edge("insert", tok, "", ""), domHost')
  /\ insertPos' = insertPos + 1
  /\ UNCHANGED <<rcv, screen, ticket, window, events, fabricRevs, fabricMounted,
                 hasPending, targetChildren, targetCtx, nextGen, appendPos, discarded, commits>>

PersistenceReplace ==
  /\ Mode = "persistence" /\ window = "mutation" /\ host.open /\ host.stage = "sealed"
  /\ H!Offer("persistence", host, H!Call("replace", "", "", <<>>), host')
  /\ N!Offer("persistence", noopHost, N!C("replace"), noopHost')
  /\ FS!Replace(fabricRevs, TargetTokens, fabricRevs')
  /\ UNCHANGED <<rcv, screen, ticket, window, events, testHost, domHost, fabricMounted, bv>>

HostCommitDone ==
  /\ window = "mutation" /\ host.open
  /\ IF Mode = "mutation" THEN ToRemove = {} /\ insertPos = Len(TargetTokens) + 1
     ELSE host.stage = "none"

PublishAndReset ==
  /\ HostCommitDone /\ phase = "settled"
  /\ LET frame == [id |-> visible.id + 1, applied |-> DOMAIN requests,
                   children |-> targetChildren, context |-> targetCtx,
                   contextReads |-> <<targetCtx, targetCtx>>, storeReads |-> <<0, 0>>]
     IN /\ C!Mutation(<<>>)
        /\ RC!Publication(frame, <<>>)
        /\ H!Offer(Mode, host, H!Call("reset", "", "", <<>>), host')
        /\ N!Offer(Mode, noopHost, N!C("reset"), noopHost')
        /\ IF Mode = "mutation" THEN
             /\ TH!Offer(testHost, TH!Control("reset"), testHost')
             /\ DH!Offer(domHost, DH!Control("reset"), domHost')
             /\ UNCHANGED fabricMounted
           ELSE
             /\ UNCHANGED <<testHost, domHost>>
             /\ fabricMounted' = Append(fabricMounted, Len(fabricRevs))
        /\ hasPending' = FALSE
        /\ commits' = commits + 1
  /\ UNCHANGED <<fabricRevs, targetChildren, targetCtx, nextGen, insertPos, appendPos, discarded>>

Layout ==
  /\ window = "layout" /\ phase = "layout"
  /\ C!Layout(<<>>, FALSE)
  /\ RC!Layout(<<>>, FALSE)
  /\ UNCHANGED <<hv, bv>>

Paint ==
  /\ C!Paint /\ RC!Paint
  /\ UNCHANGED <<hv, bv>>

Next ==
  \/ \E req \in Inputs : Submit(req)
  \/ AllocateHost \/ FinalizeDomHost
  \/ StartPersistenceSet \/ AppendPersistenceChild \/ SealPersistenceCandidate \/ DiscardPersistenceCandidate
  \/ BeginCommit \/ MutateRemove \/ MutateInsert \/ PersistenceReplace \/ PublishAndReset
  \/ Layout \/ Paint

Spec == Init /\ [][Next]_vars

\* @ref LLP 0070#b5
PublicationEnabled ==
  /\ (requests = <<>> =>
        /\ Cardinality(Inputs) = 4
        /\ Cardinality({req.context : req \in Inputs}) = 4
        /\ {req.children : req \in Inputs} =
             {<<>>, <<<<"a","item">>>>, <<<<"a","alt">>>>, <<<<"b","item">>, <<"a","item">>>>})
  /\ ~ENABLED (Next /\ ~hasPending /\ hasPending' /\ discarded')
  /\ ~ENABLED (Next /\ hasPending /\ discarded' # discarded /\
                ~(ReadyToCommit /\ Mode = "persistence" /\ ~discarded /\
                  hasPending' /\ window' = "idle" /\ noopHost'.stage = "none"))
  /\ (Mode = "persistence" /\ ReadyToCommit /\ discarded =>
       ~ENABLED (Next /\ window' = "idle" /\ noopHost'.stage = "none"))
  /\ (Mode = "persistence" /\ ReadyToCommit /\ ~discarded =>
       ENABLED (Next /\ discarded' /\ appendPos' = 1 /\ host'.stage = "none" /\ noopHost'.stage = "none"))
  /\ (hasPending /\ window = "idle" /\ ~ReadyToCommit =>
       IF Unallocated # {} THEN ENABLED (Next /\ Cardinality(Unallocated') + 1 = Cardinality(Unallocated))
       ELSE IF Mode = "mutation" THEN ENABLED (Next /\ Cardinality(UnfinishedDom') + 1 = Cardinality(UnfinishedDom))
       ELSE IF noopHost.stage = "none" THEN ENABLED (Next /\ noopHost'.stage = "building" /\ appendPos' = 1)
       ELSE IF appendPos <= Len(TargetTokens)
            THEN ENABLED (Next /\ appendPos' = appendPos + 1 /\
                          noopHost'.pending = Append(noopHost.pending, TargetTokens[appendPos]))
       ELSE ENABLED (Next /\ host'.stage = "sealed" /\ noopHost'.stage = "sealed" /\
                     host'.pending = TargetTokens /\ noopHost'.pending = TargetTokens))
  /\ (~hasPending /\ window = "idle" /\ phase = "settled" /\ commits < MaxCommits =>
       \A req \in Inputs :
         ENABLED (Next /\ requests' = Append(requests, req) /\ hasPending' /\
                  targetCtx' = req.context /\ RC!Descriptions(targetChildren') = req.children))
  /\ (ReadyToCommit => ENABLED (Next /\ window' = "mutation" /\ ticket'.values = <<TargetTokens>>))
  /\ (window = "idle" /\ painted < screen.id =>
       ENABLED (Next /\ painted' = screen.id /\ UNCHANGED <<hv, bv, screen, window>>))
  /\ (window = "mutation" =>
        IF HostCommitDone THEN ENABLED (Next /\ window' = "layout" /\ screen' = ticket)
        ELSE IF Mode = "persistence" THEN ENABLED (Next /\ host'.stage = "none")
        ELSE IF ToRemove # {} THEN ENABLED (Next /\ Cardinality(ToRemove') < Cardinality(ToRemove))
        ELSE ENABLED (Next /\ insertPos' = insertPos + 1))
  /\ (window = "layout" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0070#b5 @invariant INV-ATOMIC
WindowAligned ==
  /\ (Init => testHost = TH!Start /\ domHost = DH!Start /\ fabricRevs = <<>> /\ fabricMounted = <<>>
              /\ ~hasPending /\ targetChildren = <<>> /\ targetCtx = 0 /\ nextGen = 1
              /\ insertPos = 1 /\ appendPos = 1 /\ ~discarded /\ commits = 0)
  /\ commits = screen.id /\ visible.id = commits
  /\ visible.applied = 1..commits
  /\ Len(requests) = commits + (IF hasPending THEN 1 ELSE 0)
  /\ (hasPending =>
        /\ targetCtx = requests[Len(requests)].context
        /\ RC!Descriptions(targetChildren) = requests[Len(requests)].children)
  /\ (window = "mutation" =>
        hasPending /\ ticket.id = commits + 1 /\ ticket.values = <<TargetTokens>>)
  /\ (commits > 0 => screen.values = <<VisibleTokens>>)
  /\ host.open = (window = "mutation")
  /\ noopHost.open = host.open
  /\ (Mode = "mutation" => testHost.open = host.open /\ domHost.open = host.open)
  /\ (window = "layout" => ~host.open /\ painted < screen.id)

\* @ref LLP 0070#b5 @invariant INV-ATOMIC
PublishedTreeMatchesReconciler ==
  /\ (~host.open => host.published.roots = VisibleTokens /\ noopHost.published.roots = VisibleTokens)
  /\ (Mode = "mutation" /\ ~host.open =>
        testHost.published.roots = VisibleTokens /\ domHost.published.roots = VisibleTokens)
  /\ (~host.open =>
       \A i \in DOMAIN visible.children :
         LET token == VisibleTokens[i]
             value == visible.children[i][1][1]
         IN /\ host.published.values[token] = value
            /\ noopHost.published.nodes[token].value = value
            /\ (Mode = "mutation" =>
                 testHost.published.nodes[token].value = value /\ domHost.published.nodes[token].direct = value))
  /\ (Mode = "persistence" =>
       /\ Len(fabricRevs) = commits + (IF host.open /\ host.stage = "none" THEN 1 ELSE 0)
       /\ fabricMounted = [i \in 1..commits |-> i]
       /\ FS!MountOrder(fabricMounted)
       /\ (~host.open /\ commits > 0 => fabricRevs[commits] = VisibleTokens))

\* @ref LLP 0070#b5 @invariant INV-HOST
RetiredTokensAgree ==
  /\ Cardinality(AllTokens) = 2 * MaxCommits
  /\ TokenSet(targetChildren) \subseteq AllTokens
  /\ nextGen = 1 + Cardinality(retired \cup TokenSet(visible.children) \cup TokenSet(targetChildren))
  /\ (~host.open => host.retired = retired /\ noopHost.retired = retired)
  /\ (Mode = "mutation" /\ ~host.open =>
        testHost.retired = retired /\ domHost.retired = retired)
  /\ H!Items(host.published.roots) \cap retired = {}

\* @ref LLP 0070#b5
RefinesReconcilerAndHostContracts ==
  /\ RC!Init /\ C!Init /\ host = H!Start /\ noopHost = N!Start
  /\ [][ /\ ((requests' # requests /\ RC!Request(requests'[Len(requests')]))
             \/ (visible' # visible /\ RC!Publication(visible', <<>>))
             \/ (phase = "layout" /\ RC!Layout(<<>>, FALSE))
             \/ RC!Paint
             \/ UNCHANGED rcv)
         /\ (C!Begin(ticket')
             \/ (window = "mutation" /\ C!Mutation(<<>>))
             \/ (window = "layout" /\ C!Layout(<<>>, FALSE))
             \/ C!Paint
             \/ UNCHANGED rv)
         /\ ((\E op \in {"create", "prepare", "reset", "discard", "insert", "remove", "seal", "replace"} :
                \E x \in AllTokens \cup {""}, v \in {"a", "b", ""} :
                  H!Offer(Mode, host, H!Call(op, x, v, TargetTokens), host')
                  \/ H!Offer(Mode, host, H!Call(op, x, v, <<>>), host'))
             \/ UNCHANGED host)
         /\ (Mode = "persistence" =>
               (fabricRevs' = fabricRevs \/ FS!Replace(fabricRevs, TargetTokens, fabricRevs')))
       ]_vars
====
