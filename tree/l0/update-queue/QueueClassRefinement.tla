---- MODULE QueueClassRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea: ReactFiberHooks.js:1380, ReactFiberLane.js:782.
\* Checks that the contract's class parameter agrees with ClassInclusion.
EXTENDS ClassInclusion
CONSTANTS MaxCalls, MaxId, Classes
ASSUME MaxCalls \in Nat /\ MaxCalls >= 1
VARIABLES requests, acknowledged, value, calculations, expected, checking

ApplyRequest(current, request) == Append(current, request.id)
Queue == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- ApplyRequest

Project(items) ==
  [i \in DOMAIN items |-> [id |-> items[i].id, classes |-> items[i].classes]]

Init == Queue!Init /\ expected = {} /\ checking = FALSE

Submit(class) ==
  /\ Len(requests) < MaxId
  /\ Len(requests) + 1 \in 1..MaxCalls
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
ClassInclusionMatches ==
  /\ (~checking \/ acknowledged = expected)
  /\ (Len(requests) < MaxId /\ Len(requests) < MaxCalls =>
       \A c \in Classes : ENABLED (Next /\ Len(requests') = Len(requests) + 1 /\
                                   requests'[Len(requests')].classes = {c}))
  /\ \A included \in SUBSET Classes :
       /\ ENABLED (Publish(included) /\ Next)
       /\ ENABLED (Next /\ checking' /\
                    acknowledged' = IncludedIds(Project(requests), acknowledged, included, Len(requests) + 1))

====
