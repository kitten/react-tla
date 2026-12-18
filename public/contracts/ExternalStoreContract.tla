---- MODULE ExternalStoreContract ----
EXTENDS Integers
CONSTANTS Snapshots, Subscriptions
VARIABLE observation

NoSubscription == "none"
Unreadable == "throws"

\* Snapshot tokens are Object.is equivalence classes. These relations do not
\* restrict arguments to the checker alphabets.
Changed(previous, current) == current = Unreadable \/ previous # current
Reads(current, returned) == current = returned

\* @ref LLP 0444#b2
\* The caller supplies one stable interpretation of snapshot tokens.
Projected(snapshot, text, project(_)) == text = project(snapshot)

\* @ref LLP 0019#b6
\* One text leaf, outside Suspense, with successful server and live getters.
Hydrated(shell, firstRead, live, retained, commits) ==
  /\ retained = (firstRead = shell)
  /\ commits = (IF retained /\ shell # live THEN <<shell, live>> ELSE <<live>>)

Request(previous, current, requested) == requested = Changed(previous, current)
Replace(before, desired, removed, added) ==
  /\ removed = (IF before # desired THEN before ELSE NoSubscription)
  /\ added = (IF before # desired THEN desired ELSE NoSubscription)
Review(samples, retry) ==
  retry = (\E sample \in samples : Changed(sample.before, sample.current))

Reading(current, returned) == [kind |-> "read", current |-> current, returned |-> returned]
Listening(before, desired, removed, added) ==
  [kind |-> "listen", before |-> before, desired |-> desired, removed |-> removed, added |-> added]
Checking(kind, before, current, requested) ==
  [kind |-> kind, before |-> before, current |-> current, requested |-> requested]
Reviewing(samples, retry) == [kind |-> "review", samples |-> samples, retry |-> retry]
Idle == [kind |-> "idle"]

GoodRead(e) == IF e.kind = "read" THEN Reads(e.current, e.returned) ELSE TRUE
GoodListen(e) == IF e.kind = "listen" THEN Replace(e.before, e.desired, e.removed, e.added) ELSE TRUE
GoodNotify(e) == IF e.kind = "notify" THEN Request(e.before, e.current, e.requested) ELSE TRUE
GoodRefresh(e) == IF e.kind = "refresh" THEN Request(e.before, e.current, e.requested) ELSE TRUE
GoodReview(e) == IF e.kind = "review" THEN Review(e.samples, e.retry) ELSE TRUE

Allows(e) ==
  /\ e.kind \in {"idle", "read", "listen", "notify", "refresh", "review"}
  /\ GoodRead(e) /\ GoodListen(e) /\ GoodNotify(e) /\ GoodRefresh(e) /\ GoodReview(e)
CheckAlphabet == Snapshots \cup {Unreadable}
Keys == Subscriptions \cup {NoSubscription}
Samples == [before: Snapshots, current: CheckAlphabet]
SampleSets == {{}} \cup {{a}: a \in Samples} \cup {{a,b}: a,b \in Samples}
Events ==
  {Idle}
  \cup {Reading(a,b): a,b \in Snapshots}
  \cup {Listening(a,b,c,d): a,b,c,d \in Keys}
  \cup {Checking(k,a,b,q): k \in {"notify","refresh"}, a \in Snapshots, b \in CheckAlphabet, q \in BOOLEAN}
  \cup {Reviewing(s,q): s \in SampleSets, q \in BOOLEAN}
Init == observation = Idle
Offer(event) == Allows(event) /\ observation' = event
Next == \E event \in Events : Offer(event)

\* @ref LLP 0019#b1
PublicRead == GoodRead(observation)
\* @ref LLP 0019#b2
PublicListen == GoodListen(observation)
\* @ref LLP 0019#b3
PublicNotify == GoodNotify(observation)
\* @ref LLP 0019#b4
PublicRefresh == GoodRefresh(observation)
\* @ref LLP 0019#b5
PublicReview == GoodReview(observation)
====
