---- MODULE InterruptSelection ----
EXTENDS Naturals, Sequences
VARIABLES requests, acknowledged, value, calculations, reserved, phase, frames
vars == <<requests, acknowledged, value, calculations, reserved, phase, frames>>
ApplyRequest(current, request) == Append(current, request.id)
S == INSTANCE UpdateQueueClassSelection WITH
  InitialValue <- <<>>, Apply <- ApplyRequest, DeferredClasses <- {"work"}

Init == S!Init /\ phase = "submit" /\ frames = <<value>>
Submit ==
  /\ phase = "submit" /\ S!SubmitDeferred([id |-> 1], "work")
  /\ phase' = "reserve" /\ UNCHANGED frames
Yield ==
  /\ phase = "reserve" /\ S!ReserveAny
  /\ phase' = "yield" /\ UNCHANGED frames
Interrupt ==
  /\ phase = "yield" /\ S!SubmitUrgent([id |-> 2])
  /\ phase' = "service" /\ UNCHANGED frames
Service ==
  /\ phase = "service"
  /\ UNCHANGED phase
  /\ \/ /\ S!ReserveAny /\ UNCHANGED frames
     \/ /\ S!Abort /\ UNCHANGED frames
     \/ /\ S!Publish(3, <<>>) /\ frames' = Append(frames, value')
Next == Submit \/ Yield \/ Interrupt \/ Service
Spec == Init /\ [][Next]_vars

\* @ref LLP 0445#b2
SyncFirst ==
  /\ Len(frames) <= 3
  /\ frames = SubSeq(<<<<>>, <<2>>, <<1, 2>>>>, 1, Len(frames))
  /\ (phase = "service" /\ S!Quiescent => Len(frames) = 3)

\* @ref LLP 0445#b2
Resumable ==
  /\ (phase = "submit" => ENABLED (Submit /\ Next /\ phase' = "reserve" /\ Len(requests') = 1))
  /\ (phase = "reserve" => ENABLED (Yield /\ Next /\ phase' = "yield" /\ reserved' = {"work"}))
  /\ (phase = "yield" => ENABLED (Interrupt /\ Next /\ phase' = "service" /\ Len(requests') = 2))
  /\ (phase = "service" /\ ~S!Quiescent =>
       IF reserved = {} THEN ENABLED (S!ReserveAny /\ Next /\ reserved' # {})
       ELSE IF reserved = {"work"} /\ S!Sync \in S!OutstandingClasses
            THEN ENABLED (S!Abort /\ Next /\ reserved' = {})
            ELSE ENABLED (S!Publish(3, <<>>) /\ Next /\ Len(frames') = Len(frames) + 1))
====
