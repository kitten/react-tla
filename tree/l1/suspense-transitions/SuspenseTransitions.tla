---- MODULE SuspenseTransitions ----
EXTENDS Naturals, Sequences
CONSTANTS Values, Identities, MaxCommits
VARIABLES work, waiting, pinged, target, intent, base, ticketKind
VARIABLES screen, ticket, window, events, painted

B == INSTANCE SuspenseTransitionBoundary
S == INSTANCE SuspenseContract WITH observation <- FALSE
T == INSTANCE TransitionsContract WITH observation <- FALSE, Requests <- {"request"},
       MaxCallbackCount <- 0, MaxOptimisticLength <- 0, WaitingQueueLength <- 0
C == INSTANCE RenderCommitContract

PublicFrames == INSTANCE SuspenseTransitionsContract WITH visible <- FALSE
Visible == IF screen.id = 0 THEN PublicFrames!Empty ELSE screen.values[1]
P == INSTANCE SuspenseTransitionsContract WITH visible <- Visible

wv == <<work, waiting, pinged>>
cv == <<screen, ticket, window, events, painted>>
av == <<target, intent, base, ticketKind>>
vars == <<wv, cv, av>>
Init == /\ B!Init /\ C!Init /\ target = 0 /\ intent = 0 /\ base = 10 /\ ticketKind = "none"

Kinds == {"urgent", "transition", "deferred", "async", "optimistic", "action"}
Identity == IF Visible.identity = 0 THEN intent ELSE Visible.identity
Begin(frame, kind) ==
  /\ C!Begin([id |-> screen.id + 1, values |-> <<frame>>])
  /\ ticketKind' = kind

Mount(id) ==
  /\ work = "none" /\ Visible = PublicFrames!Empty
  /\ Begin(P!Frame("content", id, 0, FALSE, 0, base, base, FALSE), "mount")
  /\ UNCHANGED <<wv, target, intent, base>>

Start(kind, value, id, blockers) ==
  /\ window = "idle" /\ value # Visible.value
  /\ (kind \notin {"urgent", "transition"} => Visible.view = "content")
  /\ B!Open(kind, blockers)
  /\ target' = value /\ intent' = id
  /\ UNCHANGED <<cv, base, ticketKind>>

Settle(token) ==
  /\ window = "idle"
  /\ B!Settle(token)
  /\ UNCHANGED <<cv, av>>

\* Urgent marker and optimistic publications keep the previously shown primary.
PreviewFrame(newBase) ==
  P!Frame("content", Visible.identity, Visible.value,
          work \in {"transition", "async", "optimistic"},
          IF work = "deferred" THEN target ELSE Visible.input,
          newBase, IF work = "optimistic" THEN newBase + 5 ELSE newBase,
          work = "action")

Preview(newBase) ==
  /\ Visible.view = "content" /\ work \in {"transition", "deferred", "async", "optimistic", "action"}
  /\ PreviewFrame(newBase) # Visible
  /\ Begin(PreviewFrame(newBase), "preview")
  /\ base' = newBase
  /\ UNCHANGED <<wv, target, intent>>

PrimaryBlocked ==
  /\ waiting \cap B!Resources # {} /\ waiting \cap (B!Async \cup B!Actions) = {}

Blocked ==
  /\ window = "idle" /\ work # "none" /\ waiting # {}
  /\ B!Consume
  /\ IF (B!Protected(work, Visible) \/ Visible.view = "fallback") \/ ~PrimaryBlocked
        THEN UNCHANGED <<cv, ticketKind>>
        ELSE Begin([Visible EXCEPT !.view = "fallback"], "fallback")
  /\ UNCHANGED <<target, intent, base>>

Ready == work # "none" /\ waiting = {}
Admit ==
  /\ Ready /\ B!Consume
  /\ Begin(P!Frame("content", Identity, target, FALSE,
           IF work = "deferred" THEN target ELSE Visible.input, base, base, FALSE), "result")
  /\ UNCHANGED <<target, intent, base>>

Publish ==
  /\ C!Mutation(<<>>)
  /\ IF ticketKind = "result" THEN B!Close ELSE UNCHANGED wv
  /\ UNCHANGED av

Layout == C!Layout(<<>>, FALSE) /\ UNCHANGED <<wv, av>>

Next ==
  \/ \E id \in Identities : Mount(id)
  \/ \E kind \in Kinds, value \in Values, id \in Identities, blockers \in SUBSET B!Resources :
        Start(kind, value, id, blockers \cup CASE kind = "async" -> B!Async
                                [] kind = "action" -> B!Actions [] OTHER -> {})
  \/ \E token \in B!Resources \cup B!Async \cup B!Actions : Settle(token)
  \/ \E newBase \in {base, 20} : Preview(newBase)
  \/ Blocked \/ Admit \/ Publish \/ Layout

Bound == screen.id <= MaxCommits
Spec == Init /\ [][Next]_vars
Candidate == ticket.values[1]

\* @ref LLP 0044#b1
PublicationEnabled ==
  /\ (window = "idle" /\ work = "none" =>
       \A k \in {"urgent", "transition", "deferred", "async", "optimistic", "action"},
          v \in Values \ {Visible.value}, id \in Identities, resources \in SUBSET B!Resources :
         (k \in {"urgent", "transition"} \/ Visible.view = "content") =>
           LET extra == CASE k = "async" -> B!Async [] k = "action" -> B!Actions [] OTHER -> {}
           IN ENABLED (Start(k, v, id, resources \cup extra) /\ Next /\ work' = k /\ target' = v /\ intent' = id /\ waiting' = resources \cup extra))
  /\ (window = "idle" /\ Visible.view = "content" /\ work \notin {"none", "urgent"} =>
       \A amount \in {base, 20} :
         PreviewFrame(amount) # Visible => ENABLED (Preview(amount) /\ Next /\ window' = "mutation" /\ ticketKind' = "preview" /\ base' = amount))
  /\ (window = "idle" /\ pinged /\ work # "none" /\ waiting # {} => ENABLED (Blocked /\ Next /\ ~pinged'))
  /\ (window = "idle" =>
       \A token \in waiting : (token # "action-two" \/ "action-one" \notin waiting) => ENABLED (Settle(token) /\ Next /\ waiting' = waiting \ {token} /\ pinged'))
  /\ (window = "idle" /\ work = "none" /\ Visible = PublicFrames!Empty =>
       \A id \in Identities : ENABLED (Mount(id) /\ Next /\ window' = "mutation" /\ ticketKind' = "mount" /\ ticket'.values[1].identity = id))
  /\ (window = "idle" /\ pinged /\ Ready => ENABLED (Next /\ window' = "mutation" /\ ticketKind' = "result"))
  /\ (window = "idle" /\ pinged /\ PrimaryBlocked /\ ~B!Protected(work, Visible) /\ Visible.view # "fallback" =>
       ENABLED (Next /\ window' = "mutation" /\ ticketKind' = "fallback"))
  /\ (window = "mutation" => ENABLED (Next /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Next /\ window' = "idle"))

\* @ref LLP 0044#b1
SuspenseHandoff ==
  window = "mutation" =>
    IF ticketKind = "fallback" THEN S!ShowFallback(
        IF Visible.view = "empty" THEN S!Empty ELSE S!Content(Visible.identity),
        [view |-> Candidate.view, identity |-> Candidate.identity])
    ELSE IF ticketKind = "result" THEN
      S!ShowContent([view |-> Visible.view, identity |-> Visible.identity],
                    [view |-> Candidate.view, identity |-> Candidate.identity], Ready, Identity)
    ELSE TRUE

\* @ref LLP 0044#b2
ProtectRevealed ==
  window = "mutation" /\ ticketKind = "fallback" =>
    ~B!Protected(work, Visible)

\* @ref LLP 0044#b3
TransitionHandoff ==
  window = "mutation" /\ ticketKind \in {"preview", "result"} =>
    LET preview == ticketKind = "preview"
        markers == IF work \in {"transition", "async", "optimistic"} THEN {"request"} ELSE {}
    IN /\ T!Pending(markers, IF preview THEN markers ELSE {}, IF Candidate.pending THEN {"request"} ELSE {})
       /\ T!Optimistic(T!AddChanges, base, IF preview /\ work = "optimistic" THEN <<5>> ELSE <<>>, Candidate.optimistic)
       /\ (work = "deferred" => T!Deferred(IF preview THEN "urgent" ELSE "background",
                                             Visible.value, target, 0, Candidate.value))
       /\ (work = "action" => T!ActionView(preview, Visible.value, target,
                                           Candidate.actionPending, Candidate.value))

\* @ref LLP 0044#b3
ActionOrder ==
  work = "action" /\ "action-one" \in waiting => "action-two" \in waiting

\* @ref LLP 0044#b4 @invariant INV-ATOMIC
Atomic ==
  [][(screen' # screen => C!Mutation(<<>>) /\ screen' = ticket)]_vars

\* @ref LLP 0044#b5
RefinesPublic ==
  /\ P!Init
  /\ [][P!Publish(Visible', work, ticketKind = "result") \/ UNCHANGED Visible]_vars
====
