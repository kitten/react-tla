---- MODULE ExternalStore ----
EXTENDS ExternalStoreContract

VARIABLE cell
Unset == "unset"

\* One reader, one successfully read candidate. The work loop owns which
\* candidates reach review and when to consume a retry request.
InitLeaf ==
  /\ Init
  /\ cell = [stage |-> "idle", lane |-> "blocking", candidate |-> Unset,
             comparison |-> Unset, reader |-> NoSubscription, getter |-> NoSubscription,
             desired |-> NoSubscription, nextGetter |-> NoSubscription, registered |-> FALSE, refresh |-> FALSE]

Render(value, subscribe, getter, lane) ==
  LET changed == \/ cell.candidate = Unset
                 \/ cell.comparison # value
                 \/ cell.reader # subscribe
                 \/ cell.getter # getter
  IN /\ cell.stage \in {"idle", "rejected"}
     /\ cell' = [cell EXCEPT !.stage = "rendered", !.lane = lane,
                    !.candidate = value, !.desired = subscribe, !.nextGetter = getter,
                    !.registered = lane = "yielding" /\ changed, !.refresh = changed]
     /\ observation' = Reading(value, value)

ReviewCandidate(live) ==
  LET samples == IF cell.registered THEN {[before |-> cell.candidate, current |-> live]} ELSE {}
      retry == cell.registered /\ (live = Unreadable \/ cell.candidate # live)
  IN /\ cell.stage = "rendered" /\ cell.lane = "yielding"
     /\ cell' = [cell EXCEPT !.stage = IF retry THEN "rejected" ELSE "ready"]
     /\ observation' = Reviewing(samples, retry)

Abandon ==
  /\ cell.stage \in {"rendered", "ready"}
  /\ cell' = [cell EXCEPT !.stage = "idle"]
  /\ observation' = Idle

Publish ==
  /\ cell.stage = "ready" \/ (cell.stage = "rendered" /\ cell.lane = "blocking")
  /\ cell' = [cell EXCEPT !.stage = "published"]
  /\ UNCHANGED observation

Connect ==
  LET desired == cell.desired
      old == cell.reader
  IN /\ cell.stage = "published"
     /\ cell' = [cell EXCEPT !.stage = "connected", !.reader = desired]
     /\ observation' = Listening(old, desired,
          IF old # desired THEN old ELSE NoSubscription,
          IF old # desired THEN desired ELSE NoSubscription)

Refresh(live) ==
  /\ cell.stage = "connected"
  /\ cell' = [cell EXCEPT !.stage = "idle", !.comparison = cell.candidate,
                 !.getter = cell.nextGetter]
  /\ observation' = IF cell.refresh
                     THEN Checking("refresh", cell.candidate, live,
                                   live = Unreadable \/ cell.candidate # live)
                     ELSE Idle

Notify(live) ==
  /\ cell.reader # NoSubscription /\ cell.comparison # Unset
  /\ UNCHANGED cell
  /\ observation' = Checking("notify", cell.comparison, live,
                                live = Unreadable \/ cell.comparison # live)

Detach ==
  /\ cell.stage = "idle" /\ cell.reader # NoSubscription
  /\ cell' = [cell EXCEPT !.comparison = Unset, !.candidate = Unset,
                 !.reader = NoSubscription, !.getter = NoSubscription]
  /\ observation' = Listening(cell.reader, NoSubscription, cell.reader, NoSubscription)

LeafNext ==
  \/ \E value \in Snapshots, subscribe,getter \in Subscriptions, lane \in {"yielding","blocking"} :
       Render(value, subscribe, getter, lane)
  \/ \E live \in CheckAlphabet : ReviewCandidate(live) \/ Refresh(live) \/ Notify(live)
  \/ Publish \/ Connect \/ Detach \/ Abandon

\* @ref LLP 0019#b1
SnapshotRead == GoodRead(observation)
\* @ref LLP 0019#b2
SubscriptionLifecycle == GoodListen(observation)
\* @ref LLP 0019#b3
NotificationRequests == GoodNotify(observation)
\* @ref LLP 0019#b4
RefreshRequests == GoodRefresh(observation)
\* @ref LLP 0019#b5
ReviewRejectsStale == GoodReview(observation)

\* @ref LLP 0019#b5
RegistrationMatches ==
  cell.stage = "rendered" =>
    cell.registered = (cell.lane = "yielding" /\
      (cell.comparison # cell.candidate \/ cell.reader # cell.desired \/ cell.getter # cell.nextGetter))
\* @ref LLP 0019#b5
RejectedCandidateNotPublished ==
  (IF observation.kind = "review" THEN observation.retry ELSE FALSE) =>
    cell.stage = "rejected"
====
