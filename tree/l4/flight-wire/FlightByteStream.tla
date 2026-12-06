---- MODULE FlightByteStream ----
EXTENDS Naturals, Sequences

CONSTANTS Payload, RowEnds, Capacities, Fault
VARIABLES offset, cuts, queued, seen, request, ending, terminal, result, ended

vars == <<offset, cuts, queued, seen, request, ending, terminal, result, ended>>
N == Len(Payload)
Min(a, b) == IF a < b THEN a ELSE b
RowEnd == CHOOSE e \in RowEnds: e > offset /\ \A f \in RowEnds: f > offset => e <= f
MainPayload == <<1, 2, 3, 4>>
AltPayload == <<5, 4, 3, 2, 1, 0>>
Available == Min(request[1], Len(queued))
FillReady == request[1] > 0 /\ Available >= request[2]
HeadEnd == CHOOSE e \in cuts: e > Len(seen) /\ \A f \in cuts: f > Len(seen) => e <= f

Init ==
  /\ offset = 0
  /\ cuts = {}
  /\ queued = <<>>
  /\ seen = <<>>
  /\ request = <<0, 0>>
  /\ ending \in {"close", "error"}
  /\ terminal = "none"
  /\ result = "none"
  /\ ended = FALSE

\* Headers and transport callback boundaries are erased. A callback
\* crossing rows can take several Fragment steps.
Fragment ==
  /\ offset < N /\ ~FillReady
  /\ \E last \in (offset + 1)..RowEnd:
       /\ offset' = last
       /\ cuts' = IF Fault = "preserve boundary" THEN cuts \cup {last} ELSE cuts
       /\ queued' = IF Fault = "drop partial" /\ last < RowEnd THEN queued
                     ELSE queued \o SubSeq(Payload, offset + 1, last)
  /\ UNCHANGED <<seen, request, ending, terminal, result, ended>>

ReceiveTerminal ==
  /\ offset = N /\ terminal = "none" /\ ~FillReady
  /\ ending = "error" \/ request = <<0, 0>>
  /\ terminal' = ending
  /\ queued' = IF ending = "error" THEN <<>> ELSE queued
  /\ UNCHANGED <<offset, cuts, seen, request, ending, result, ended>>

End ==
  /\ terminal # "none" /\ ~ended
  /\ ended' = TRUE
  /\ UNCHANGED <<offset, cuts, queued, seen, request, ending, terminal, result>>

Call ==
  /\ request = <<0, 0>> /\ result = "none"
  /\ \E capacity \in Capacities: \E minimum \in {1, capacity}:
       /\ request' = <<capacity, minimum>>
  /\ UNCHANGED <<offset, cuts, queued, seen, ending, terminal, result, ended>>

ReadBytes ==
  /\ FillReady /\ terminal # "error"
  /\ LET count == IF Fault = "preserve boundary" THEN Min(Available, HeadEnd - Len(seen)) ELSE Available IN
       /\ seen' = seen \o SubSeq(queued, 1, count)
       /\ queued' = SubSeq(queued, count + 1, Len(queued))
  /\ request' = <<0, 0>>
  /\ UNCHANGED <<offset, cuts, ending, terminal, result, ended>>

ReadTerminal ==
  /\ request[1] > 0 /\ terminal # "none"
  /\ terminal = "error" \/ queued = <<>>
  /\ request' = <<0, 0>>
  /\ result' = terminal
  /\ UNCHANGED <<offset, cuts, queued, seen, ending, terminal, ended>>

Next == Fragment \/ ReceiveTerminal \/ End \/ Call \/ ReadBytes \/ ReadTerminal
Spec == Init /\ [][Next]_vars

\* @ref LLP 0094#b5 @invariant INV-BYTEPREFIX
BytePrefix ==
  /\ seen = SubSeq(Payload, 1, Len(seen))
  /\ Len(seen) <= offset
  /\ (IF terminal = "error" THEN queued = <<>>
      ELSE seen \o queued = SubSeq(Payload, 1, offset))
  /\ result = "close" => terminal = "close" /\ seen = Payload
  /\ result = "error" => terminal = "error"

\* @ref LLP 0094#b6
QueueFill ==
  [][seen' # seen => request[2] > 0 /\ Available >= request[2] /\
                     Len(seen') - Len(seen) = Available]_vars

====
