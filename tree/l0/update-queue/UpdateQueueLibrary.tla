---- MODULE UpdateQueueLibrary ----
EXTENDS Naturals, Sequences
CONSTANT MaxCalls
VARIABLES requests, acknowledged, value, calculations, stage

ApplyRequest(current, request) == Append(current, request.id)
Queue == INSTANCE UpdateQueueContract WITH MaxCalls <- MaxCalls, InitialValue <- <<>>, Apply <- ApplyRequest

First == <<[id |-> 1]>>
Second == <<[id |-> 2]>>
Request == [id |-> 3]

Init == Queue!Init /\ stage = 0

Next ==
  \/ /\ stage = 0 /\ stage' = 1 /\ Queue!Calculate(First)
  \/ /\ stage = 1 /\ stage' = 2 /\ Queue!Calculate(Second)
  \/ /\ stage = 2 /\ stage' = 3 /\ Queue!Submit(Request, "urgent", {First, Second})
  \/ /\ stage = 3 /\ UNCHANGED <<requests, acknowledged, value, calculations, stage>>

(* @ref LLP 0010#b6 @source DERIVED *)
CompleteCalculationsRequired ==
  stage # 2 \/
    /\ calculations = {First, Second}
    /\ ENABLED Queue!Submit(Request, "urgent", {First, Second})
    /\ ~ENABLED Queue!Submit(Request, "urgent", {First})
    /\ ~ENABLED Queue!Submit(Request, "urgent", {Second})
    /\ ~ENABLED Queue!Submit(Request, "urgent", {})

====
