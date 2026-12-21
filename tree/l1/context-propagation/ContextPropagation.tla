---- MODULE ContextPropagation ----
EXTENDS Integers, Sequences
CONSTANTS Versions, MaxOffers, Topologies
VARIABLES payloads, work, submitted, receipts, acknowledged
VARIABLES placed, kind, ctx, above, shown, earlier, reading, revised
VARIABLES screen, ticket, window, events, painted

B == INSTANCE ContextPropagationBoundary
U == INSTANCE ConcurrentUpdatesContract WITH Sync <- "sync", Deferred <- {"deferred"},
       screen <- acknowledged
C == INSTANCE ContextContract WITH MaxFibers <- 6, Contexts <- {"a", "b"},
       InitialContext <- "a", Values <- Versions \cup {0}, DefaultValue <- 0
R == INSTANCE RenderCommitContract

Visible == IF screen.id = 0 THEN [id |-> 0, providers |-> <<>>, owners |-> <<>>, readings |-> <<>>]
           ELSE screen.values[1]
P == INSTANCE ContextPropagationContract WITH visible <- Visible

bv == <<payloads, work>>
uv == <<submitted, receipts, acknowledged>>
rv == <<screen, ticket, window, events, painted>>
cv == <<placed, kind, ctx, above, shown, earlier, reading, revised>>
vars == <<bv, uv, rv, cv>>

Init == B!Init /\ U!Init /\ R!Init /\ C!Init
Roles == <<"provider", "provider", "consumer", "consumer", "consumer", "consumer">>

Arrange(topology) ==
  /\ C!Place(Roles, <<"a", IF topology = "shadow" THEN "a" ELSE "b", "a", "a", "a", "a">>,
             <<0, 1, 1, 1, 2, 2>>)
  /\ UNCHANGED <<bv, uv, rv>>

Offer(provider, version, lane) ==
  /\ screen.id > 0
  /\ B!Offer(provider, version) /\ U!Dispatch(lane)
  /\ UNCHANGED <<rv, cv>>

Admitted(ids) ==
  [i \in C!Ids |-> IF kind[i] = "provider" THEN B!Version(ids, i, 0) ELSE 0]
Owners == <<1, 1, C!OracleNearest(5), C!OracleNearest(6)>>
Frame(values) ==
  [id |-> screen.id + 1, providers |-> <<values[1], values[2]>>,
   owners |-> Owners, readings |-> <<C!Chosen(3, values), C!Chosen(4, values),
                                      C!Chosen(5, values), C!Chosen(6, values)>>]
Arm(values) == R!Begin([id |-> screen.id + 1, values |-> <<Frame(values)>>])

Mount ==
  /\ placed /\ screen.id = 0
  /\ Arm(Admitted({}))
  /\ UNCHANGED <<bv, uv, cv>>

Capture(lanes) ==
  /\ window = "idle" /\ screen.id > 0
  /\ \E i \in DOMAIN submitted \ receipts : submitted[i].lane \in lanes
  /\ B!Capture(Len(submitted) + 1, lanes)
  /\ UNCHANGED <<uv, rv, cv>>

Abort == window = "idle" /\ B!Release /\ UNCHANGED <<uv, rv, cv>>
Selection == receipts \cup B!Eligible(submitted)

Admit ==
  /\ work # B!NoWork
  /\ Arm(Admitted(Selection))
  /\ UNCHANGED <<bv, uv, cv>>

Candidate == ticket.values[1]

Publish ==
  /\ R!Mutation(<<>>)
  /\ IF work = B!NoWork
        THEN /\ screen.id = 0 /\ UNCHANGED <<bv, uv>>
        ELSE /\ U!Publication(work.cut, work.lanes)
             /\ B!Release
  /\ C!Publish(Admitted(IF work = B!NoWork THEN {} ELSE Selection))

Layout == R!Layout(<<>>, FALSE) /\ UNCHANGED <<bv, uv, cv>>

Next ==
  \/ \E topology \in Topologies : Arrange(topology)
  \/ Mount
  \/ \E p \in {1, 2}, v \in Versions, l \in {"sync", "deferred"} : Offer(p, v, l)
  \/ \E l \in {"sync", "deferred"} : Capture({l})
  \/ Abort \/ Admit \/ Publish \/ Layout

Bound == Len(submitted) <= MaxOffers
Spec == Init /\ [][Next]_vars

\* @ref LLP 0045#b1
CapturedPrefix ==
  /\ Len(submitted) = Len(payloads)
  /\ work # B!NoWork =>
       /\ work.cut \in 1..(Len(submitted) + 1)
       /\ B!Eligible(submitted) \ receipts # {}

\* @ref LLP 0045#b1
FrozenPrefix ==
  [][(work # B!NoWork /\ work' # B!NoWork =>
       /\ work' = work /\ receipts' = receipts
       /\ SubSeq(payloads', 1, work.cut - 1) = SubSeq(payloads, 1, work.cut - 1))]_vars

\* @ref LLP 0045#b2
PublicationEnabled ==
  /\ (window = "idle" /\ work # B!NoWork => ENABLED (Abort /\ Next /\ work' = B!NoWork))
  /\ (~placed => \A topology \in Topologies : ENABLED (Arrange(topology) /\ Next /\ placed' /\ ctx'[2] = (IF topology = "shadow" THEN "a" ELSE "b")))
  /\ (screen.id > 0 /\ Len(submitted) < MaxOffers =>
       \A p \in {1, 2}, v \in Versions, l \in {"sync", "deferred"} : ENABLED (Offer(p, v, l) /\ Next /\ payloads' = Append(payloads, [provider |-> p, version |-> v]) /\
                                              Len(submitted') = Len(submitted) + 1 /\ submitted'[Len(submitted')].lane = l))
  /\ (window = "idle" /\ work = B!NoWork =>
       \A i \in DOMAIN submitted \ receipts : ENABLED (Capture({submitted[i].lane}) /\ Next /\ work'.cut = Len(submitted) + 1 /\ work'.lanes = {submitted[i].lane}))
  /\ (window = "idle" /\ placed /\ (screen.id = 0 \/ work # B!NoWork) =>
       ENABLED (Next /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0045#b2
ContextHandoff ==
  window = "mutation" =>
    Candidate.providers =
      LET values == Admitted(IF work = B!NoWork THEN {} ELSE Selection)
      IN <<values[1], values[2]>>

\* @ref LLP 0045#b2
ChildAgreement ==
  /\ C!Init
  /\ [][(\E topology \in Topologies : Arrange(topology)) \/
        (C!Publish(Admitted(IF work = B!NoWork THEN {} ELSE Selection)) /\
          screen'.id > screen.id /\ Visible'.readings = <<reading'[3], reading'[4], reading'[5], reading'[6]>>)
        \/ (screen' = screen /\ UNCHANGED cv)]_vars

\* @ref LLP 0045#b3 @invariant INV-ATOMIC
Atomic == [][(screen' # screen => R!Mutation(<<>>) /\ screen' = ticket)]_vars

\* @ref LLP 0045#b4 @invariant INV-TEAR
OneProviderOneVersion ==
  screen.id = 0 \/
    \A i, j \in 1..4 :
      C!OracleNearest(i + 2) = C!OracleNearest(j + 2) =>
        Visible.readings[i] = Visible.readings[j]

\* @ref LLP 0045#b5
RefinesPublic == P!Init /\ [][P!Publish(Visible') \/ UNCHANGED Visible]_vars
====
