---- MODULE StorePublication ----
EXTENDS Naturals
CONSTANTS Snapshots, Subscriptions
VARIABLES observation, subscription, sampled, installed, phase, retryNeeded,
          text, lastSnapshot, wasPending, getter

Project(token) == IF token = "v0" THEN "server" ELSE "client"
Env == INSTANCE ExternalStoreEnvironment WITH Project <- Project
CheckInputs == Snapshots \cup {"throws"}
Keys == Subscriptions \cup {"none"}

Init ==
  /\ Env!Init
  /\ text = "empty" /\ lastSnapshot = "unset"
  /\ wasPending = FALSE /\ getter = "unset"

Observe ==
  \/ \E v, returned \in Snapshots :
       /\ getter' = v
       /\ (Env!Read(v, returned) \/ Env!ReadSync(v, returned))
  \/ /\ UNCHANGED getter
     /\ \/ \E v \in CheckInputs, requested \in BOOLEAN :
             Env!Review(v, requested) \/ Env!Refresh(v, requested) \/ Env!Notify(v, requested)
        \/ \E desired \in Subscriptions, removed, added \in Keys : Env!Listen(desired, removed, added)
  \/ /\ getter' = "unset"
     /\ \E removed \in Keys : Env!Detach(removed)

Next ==
  /\ wasPending' = retryNeeded
  /\ \/ /\ Observe
        /\ UNCHANGED <<text, lastSnapshot>>
     \/ /\ text' \in {"server", "client"}
        /\ Env!Publish(text')
        /\ lastSnapshot' = sampled /\ UNCHANGED getter

\* @ref LLP 0444#b1
SampleAndReview ==
  CASE observation.kind = "read" ->
      /\ sampled = observation.current /\ sampled = getter
      /\ (wasPending => phase # "review")
    [] observation.kind = "review" ->
      LET stale == \E pair \in observation.samples : pair.current # sampled
      IN /\ observation.retry = stale /\ retryNeeded = stale
         /\ (stale => phase = "idle")
    [] OTHER -> TRUE

\* @ref LLP 0444#b1
RefreshAndDelivery ==
  IF observation.kind \in {"refresh", "notify"}
  THEN /\ observation.before = installed
       /\ observation.requested = (observation.current # installed)
       /\ retryNeeded = (observation.requested \/ (observation.kind = "notify" /\ wasPending))
       /\ Env!Quiescent = ~retryNeeded
  ELSE TRUE

\* @ref LLP 0444#b1
ListenerIdentity ==
  IF observation.kind = "listen"
  THEN /\ subscription = observation.desired
       /\ observation.removed = (IF observation.before = subscription THEN "none" ELSE observation.before)
       /\ observation.added = (IF observation.before = subscription THEN "none" ELSE subscription)
  ELSE TRUE

\* @ref LLP 0444#b2
PublishedProjection ==
  /\ (lastSnapshot = "unset" => text = "empty")
  /\ (lastSnapshot = "v0" => text = "server")
  /\ (lastSnapshot = "v1" => text = "client")
  /\ (Env!Quiescent /\ subscription # "none" => lastSnapshot = installed)
====
