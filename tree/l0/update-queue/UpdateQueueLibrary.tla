---- MODULE UpdateQueueLibrary ----
EXTENDS Naturals, Sequences
CONSTANT MaxCalls
ASSUME MaxCalls \in Nat /\ MaxCalls >= 1
VARIABLES requests, acknowledged, value, calculations, stage

ApplyRequest(current, request) == Append(current, request.id)
Queue == INSTANCE UpdateQueueContract WITH InitialValue <- <<>>, Apply <- ApplyRequest

First == <<[id |-> 1]>>
Second == <<[id |-> 2]>>
Request == [id |-> 3]

Init == Queue!Init /\ stage = 0

Submit(request, prepared) ==
  /\ request.id \in 1..MaxCalls
  /\ Queue!Submit(request, "urgent", prepared)

Next ==
  \/ /\ stage = 0 /\ stage' = 1 /\ Queue!Calculate(First)
  \/ /\ stage = 1 /\ stage' = 2 /\ Queue!Calculate(Second)
  \/ /\ stage = 2 /\ stage' = 3 /\ Submit(Request, {First, Second})
  \/ /\ stage = 3 /\ UNCHANGED <<requests, acknowledged, value, calculations, stage>>

(* @ref LLP 0010#b6 @source DERIVED *)
CompleteCalculationsRequired ==
  stage # 2 \/
    /\ calculations = {First, Second}
    /\ ENABLED Submit(Request, {First, Second})
    /\ ~ENABLED Submit(Request, {First})
    /\ ~ENABLED Submit(Request, {Second})
    /\ ~ENABLED Submit(Request, {})
    /\ ENABLED Submit([id |-> MaxCalls], {First, Second})
    /\ ENABLED Queue!Submit([id |-> MaxCalls + 1], "urgent", {First, Second})
    /\ ~ENABLED Submit([id |-> MaxCalls + 1], {First, Second})

====
