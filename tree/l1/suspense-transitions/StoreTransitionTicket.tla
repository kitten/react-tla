---- MODULE StoreTransitionTicket ----
EXTENDS Naturals, Sequences
CONSTANT MaxBlockers
VARIABLES version, listening, samples, work, waiting, pinged, phase,
          kind, owner, attempt, cut, debt, view, sealed, published, failure, discarded
B == INSTANCE StoreWorkBoundary
W == INSTANCE SuspenseTransitionBoundary
X == INSTANCE ExternalStoreContract WITH Snapshots <- {}, Subscriptions <- {}, observation <- 0
P == INSTANCE ExternalStoresContract WITH Snapshots <- {}, published <- published
R == INSTANCE ResourceAttemptEnvironment

store == <<version,listening,samples>>
resource == <<work,waiting,pinged>>
meta == <<kind,owner,attempt,cut>>
output == <<view,sealed,published>>
vars == <<store,resource,phase,meta,debt,output,failure,discarded>>
Tokens == IF MaxBlockers = 1 THEN {"a"} ELSE {"a","b"}
Ticket == R!Ticket("book", 1, owner, attempt)
Batch(n, values) == [id |-> n, values |-> values]
Blank == [ticket |-> R!Ticket("book",0,0,0), cut |-> 0, id |-> 0, values |-> <<>>]
Before == [view |-> IF owner = 1 THEN "content" ELSE "empty"]
Init ==
  /\ B!Init("v0") /\ W!Init /\ P!Init
  /\ phase = "new" /\ owner \in {1,2} /\ kind \in {"urgent","transition"}
  /\ attempt = 0 /\ cut = 0 /\ debt = "none"
  /\ failure = FALSE /\ discarded = {}
  /\ view = "content" /\ sealed = Blank

Start ==
  /\ phase = "new" /\ B!Activate /\ W!Open(kind, Tokens)
  /\ phase' = "read" /\ attempt' = 1 /\ cut' = 1
  /\ UNCHANGED <<kind, owner, debt, output, failure, discarded>>

Write ==
  /\ phase \in {"read","suspended","review","sealed","refresh"} /\ version = "v0"
  /\ B!Write("v1") /\ debt' = "queued"
  /\ UNCHANGED <<resource,phase,meta,output,failure,discarded>>
Notify ==
  /\ listening /\ debt = "queued" /\ debt' = "sync"
  /\ UNCHANGED <<store,resource,phase,meta,output,failure,discarded>>
Read ==
  /\ phase = "read" /\ Len(samples) < 2
  /\ B!Save(version, TRUE)
  /\ UNCHANGED <<resource,phase,meta,debt,output,failure,discarded>>
Suspend ==
  /\ phase = "read" /\ Len(samples) = 2 /\ W!Consume
  /\ phase' = "suspended"
  /\ view' = IF kind = "transition" /\ owner = 1 THEN "content" ELSE "fallback"
  /\ UNCHANGED <<store,meta,debt,sealed,published,failure,discarded>>
Settle(token, reject) ==
  /\ phase = "suspended" /\ W!Settle(token) /\ failure' = (failure \/ reject)
  /\ phase' = IF waiting' = {} THEN "review" ELSE phase
  /\ UNCHANGED <<store,meta,debt,output,discarded>>

Stale == \E i \in DOMAIN samples : samples[i].value # version
Review ==
  /\ phase = "review" /\ W!Consume
  /\ phase' = IF Stale \/ debt = "sync" THEN "discard" ELSE "seal"
  /\ UNCHANGED <<store,meta,debt,output,failure,discarded>>
Discard ==
  /\ phase = "discard" /\ B!Clear
  /\ discarded' = discarded \cup {attempt}
  /\ phase' = "retry"
  /\ UNCHANGED <<resource,meta,debt,output,failure>>
RetryBlocking ==
  /\ phase = "retry"
  /\ attempt' = attempt + 1 /\ cut' = 2
  /\ samples' = <<[value |-> version,registered |-> FALSE], [value |-> version,registered |-> FALSE]>>
  /\ phase' = "seal" /\ debt' = "none"
  /\ UNCHANGED <<version,listening,resource,kind,owner,output,failure,discarded>>
Seal ==
  /\ phase = "seal" /\ phase' = "sealed"
  /\ sealed' = [ticket |-> Ticket, cut |-> cut, id |-> published.id + 1, values |-> B!Values]
  /\ UNCHANGED <<store,resource,meta,debt,view,published,failure,discarded>>
Publish ==
  /\ phase = "sealed" /\ phase' = "refresh"
  /\ published' = Batch(sealed.id, sealed.values)
  /\ view' = IF failure THEN "error" ELSE "content"
  /\ UNCHANGED <<store,resource,meta,debt,sealed,failure,discarded>>
Refresh ==
  /\ phase = "refresh" /\ B!Clear
  /\ IF published.values[1] # version
     THEN /\ phase' = "retry" /\ UNCHANGED resource
     ELSE /\ phase' = "done" /\ W!Close
  /\ debt' = "none"
  /\ UNCHANGED <<meta,output,failure,discarded>>
Next ==
  \/ Start \/ Write \/ Notify \/ Read \/ Suspend
  \/ \E b \in Tokens, reject \in BOOLEAN : Settle(b, reject)
  \/ Review \/ Discard \/ RetryBlocking \/ Seal \/ Publish \/ Refresh
Spec == Init /\ [][Next]_vars

\* @ref LLP 0448#b4
ProtectedScreen ==
  phase \in {"suspended","review"} =>
    /\ view = (IF W!Protected(work, Before) THEN "content" ELSE "fallback")
    /\ listening /\ work = kind
    /\ DOMAIN samples = {1,2} /\ \A i \in DOMAIN samples : samples[i].registered

\* A service opportunity is local to its predecessor, even when another
\* path reaches the same state. The specification still permits stuttering.
ServiceAvailable ==
  CASE phase = "new" ->
         ENABLED (Next /\ phase' = "read"
                       /\ waiting' = (IF MaxBlockers = 1 THEN {"a"} ELSE {"a","b"}))
    [] phase = "read" ->
         IF Len(samples) < 2
         THEN ENABLED (Next /\ samples' = Append(samples, [value |-> version, registered |-> TRUE]))
         ELSE ENABLED (Next /\ phase' = "suspended")
    [] phase = "suspended" ->
         /\ waiting # {}
         /\ \A b \in waiting, rejected \in BOOLEAN :
              ENABLED (Next /\ waiting' = waiting \ {b} /\ failure' = (failure \/ rejected)
                            /\ phase' = (IF waiting' = {} THEN "review" ELSE "suspended"))
    [] phase = "review" ->
         LET invalid == debt = "sync" \/ B!Values # <<version,version>>
         IN ENABLED (Next /\ phase' = (IF invalid THEN "discard" ELSE "seal"))
    [] phase = "discard" -> ENABLED (Next /\ phase' = "retry")
    [] phase = "retry" -> ENABLED (Next /\ phase' = "seal")
    [] phase = "seal" -> ENABLED (Next /\ phase' = "sealed")
    [] phase = "sealed" -> ENABLED (Next /\ phase' = "refresh")
    [] phase = "refresh" -> ENABLED (Next /\ phase' \in {"retry","done"})
    [] OTHER -> phase = "done" /\ ~ENABLED Next

\* @ref LLP 0448#b4
ReviewCut ==
  /\ ServiceAvailable
  /\ (version = "v0" /\ phase \in {"read","suspended","review","sealed","refresh"} =>
        ENABLED (Next /\ version' = "v1" /\ debt' = "queued" /\ UNCHANGED <<phase,samples>>))
  /\ (debt = "queued" =>
        ENABLED (Next /\ debt' = "sync" /\ UNCHANGED <<phase,store,meta,output>>))
  /\ (phase = "seal" => B!Values = <<version,version>>)
  /\ (phase \in {"sealed","refresh"} => sealed.values = B!Values)
  /\ (phase = "sealed" => sealed.id = published.id + 1)
  /\ (phase \in {"refresh","done"} => view = (IF failure THEN "error" ELSE "content"))
  /\ (phase \in {"sealed","refresh","done"} =>
        /\ sealed.ticket = Ticket /\ sealed.cut = cut
        /\ sealed.ticket.attempt \notin discarded
        /\ waiting = {} /\ P!Coherent(sealed.values))
  /\ (phase = "done" => published.values = <<version,version>> /\ debt = "none")

\* @ref LLP 0448#b4
TicketRefinement ==
  [][ /\ UNCHANGED <<kind, owner>>
      /\ (failure' # failure => phase = "suspended" /\ waiting' # waiting /\ failure')
      /\ (debt' # debt =>
           CASE debt' = "queued" -> version = "v0" /\ version' = "v1"
             [] debt' = "sync" -> debt = "queued" /\ UNCHANGED <<phase,store>>
             [] OTHER -> debt' = "none" /\ phase \in {"retry","refresh"})
      /\ (IF phase = "new" /\ phase' = "read" THEN attempt' = 1 /\ cut' = 1
          ELSE IF phase = "retry" /\ phase' = "seal"
               THEN attempt' = 2 /\ cut' = 2
               ELSE UNCHANGED <<attempt,cut>>)
      /\ (IF phase = "seal" /\ phase' = "sealed"
          THEN sealed' = [ticket |-> Ticket, cut |-> cut, id |-> published.id + 1,
                          values |-> <<samples[1].value, samples[2].value>>]
          ELSE UNCHANGED sealed)
      /\ (phase = "review" /\ phase' # phase =>
           /\ phase' \in {"seal","discard"} /\ UNCHANGED store
           /\ X!Review(B!ReviewSet, Stale)
           /\ (phase' = "discard") = (Stale \/ debt = "sync"))
      /\ (IF phase = "discard" /\ phase' = "retry"
          THEN discarded' = discarded \cup {attempt}
          ELSE UNCHANGED discarded)
      /\ (IF phase = "sealed" /\ phase' = "refresh"
          THEN P!Publish(Batch(sealed.id, sealed.values))
          ELSE UNCHANGED published)
      /\ (phase = "refresh" /\ phase' \in {"done","retry"} =>
           X!Request(published.values[1], version, phase' = "retry")) ]_vars
====
