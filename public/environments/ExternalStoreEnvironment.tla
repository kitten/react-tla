---- MODULE ExternalStoreEnvironment ----
\* @ref LLP 0444#b1
\* One registered yielding read or a blocking read, followed by a
\* publication, subscription edge and saved-snapshot refresh.
EXTENDS Naturals
CONSTANTS Snapshots, Subscriptions, Project(_)
VARIABLES observation, subscription, sampled, installed, phase, retryNeeded

Store == INSTANCE ExternalStoreContract
Valid == Snapshots # {} /\ Subscriptions # {}
         /\ "unset" \notin Snapshots /\ Store!Unreadable \notin Snapshots /\ Store!NoSubscription \notin Subscriptions
ASSUME Valid
Comparison == Snapshots \cup {Store!Unreadable}

Init ==
  /\ Store!Init
  /\ subscription = Store!NoSubscription
  /\ sampled = "unset" /\ installed = "unset"
  /\ phase = "idle" /\ retryNeeded = FALSE

Begin(current, returned, yielding) ==
  /\ phase = "idle" /\ current \in Snapshots
  /\ ~(yielding /\ retryNeeded)
  /\ Store!Offer(Store!Reading(current, returned))
  /\ sampled' = returned
  /\ phase' = IF yielding THEN "review" ELSE "ready"
  /\ retryNeeded' = FALSE
  /\ UNCHANGED <<subscription, installed>>

Read(current, returned) == Begin(current, returned, TRUE)
ReadSync(current, returned) == Begin(current, returned, FALSE)

Review(current, retry) ==
  /\ phase = "review" /\ current \in Comparison
  /\ Store!Offer(Store!Reviewing({[before |-> sampled, current |-> current]}, retry))
  /\ phase' = IF retry THEN "idle" ELSE "ready"
  /\ retryNeeded' = retry
  /\ UNCHANGED <<subscription, sampled, installed>>

\* @ref LLP 0444#b2
Publish(text) ==
  /\ phase = "ready"
  /\ Store!Projected(sampled, text, Project)
  /\ phase' = "published"
  /\ UNCHANGED <<observation, subscription, sampled, installed, retryNeeded>>

Listen(desired, removed, added) ==
  /\ phase = "published" /\ desired \in Subscriptions
  /\ Store!Offer(Store!Listening(subscription, desired, removed, added))
  /\ phase' = "connected" /\ subscription' = desired
  /\ UNCHANGED <<sampled, installed, retryNeeded>>

Refresh(current, requested) ==
  /\ phase = "connected" /\ current \in Comparison
  /\ Store!Offer(Store!Checking("refresh", sampled, current, requested))
  /\ installed' = sampled
  /\ phase' = "idle" /\ retryNeeded' = requested
  /\ UNCHANGED <<sampled, subscription>>

Notify(current, requested) ==
  /\ phase = "idle" /\ subscription # Store!NoSubscription /\ current \in Comparison
  /\ Store!Offer(Store!Checking("notify", installed, current, requested))
  /\ retryNeeded' = (retryNeeded \/ requested)
  /\ UNCHANGED <<phase, subscription, sampled, installed>>

Detach(removed) ==
  /\ phase = "idle" /\ subscription # Store!NoSubscription
  /\ Store!Offer(Store!Listening(subscription, Store!NoSubscription, removed, Store!NoSubscription))
  /\ subscription' = Store!NoSubscription /\ installed' = "unset"
  /\ sampled' = "unset" /\ retryNeeded' = FALSE
  /\ UNCHANGED phase

Quiescent == phase = "idle" /\ ~retryNeeded
====
