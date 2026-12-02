---- MODULE QueueClassRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1380, ReactFiberLane.js:782.
\* UpdateQueueContract is unchanged. This checks that its class parameter
\* agrees with ClassInclusion.
EXTENDS ClassInclusion
CONSTANTS MaxCalls, MaxId, Classes
VARIABLES requests, acknowledged, value, calculations, expected, checking

ApplyRequest(current, request) == Append(current, request.id)
Queue == INSTANCE UpdateQueueContract WITH MaxCalls <- MaxCalls, InitialValue <- <<>>, Apply <- ApplyRequest

Project(items) ==
  [i \in DOMAIN items |-> [id |-> items[i].id, classes |-> items[i].classes]]

Init == Queue!Init /\ expected = {} /\ checking = FALSE

Submit(class) ==
  /\ Len(requests) < MaxId
  /\ Queue!Submit([id |-> Len(requests) + 1], class, calculations)
  /\ checking' = FALSE
  /\ UNCHANGED expected

Calculate ==
  /\ Queue!Calculate(<<>>)
  /\ checking' = FALSE
  /\ UNCHANGED expected

Publish(included) ==
  /\ Queue!Publish(included, Len(requests) + 1, <<>>)
  /\ expected' = IncludedIds(Project(requests), acknowledged, included, Len(requests) + 1)
  /\ checking' = TRUE

Next ==
  \/ \E class \in Classes : Submit(class)
  \/ Calculate
  \/ \E included \in SUBSET Classes : Publish(included)

(* @ref LLP 0005#b3 @source DERIVED *)
ClassInclusionMatches == ~checking \/ acknowledged = expected

====
