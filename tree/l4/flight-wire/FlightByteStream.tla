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

\* A descriptor retains its full capacity and minimum until the call
\* settles. This oracle does not use Available, FillReady or Min.
Idle == <<0, 0>>
CanFill == request # Idle /\ Len(queued) >= request[2]
CanFinish == request # Idle /\ terminal # "none" /\ queued = <<>>
Descriptors == {<<c, m>> : c \in Capacities, m \in Capacities \cup {1}}
ValidCalls == {r \in Descriptors : r[2] = 1 \/ r[2] = r[1]}

ReadChoices ==
  /\ request \in ValidCalls \cup {Idle}
  /\ (result # "none" => request = Idle /\ result = terminal)
  /\ \A r \in ValidCalls:
       (ENABLED (Next /\ request' = r /\ request' # request)) =
         (request = Idle /\ result = "none")
  /\ (ENABLED (Next /\ seen' # seen)) = CanFill
  /\ (ENABLED (Next /\ result' # result)) = CanFinish

\* A callback can stop at any payload byte up to the current row end.
\* The fragment cannot cross a row end strictly between its two offsets.
MayReceive(n) ==
  /\ ~CanFill /\ offset < n /\ n <= Len(Payload)
  /\ (offset + 1)..(n - 1) \cap RowEnds = {}

TransportStep ==
  /\ ending' = ending
  /\ (offset' # offset =>
       MayReceive(offset') /\ UNCHANGED <<request, seen, terminal, result>>)
  /\ (terminal' # terminal => UNCHANGED <<request, seen, offset, result>>)
  /\ (request = Idle /\ request' # Idle =>
       UNCHANGED <<offset, cuts, queued, seen, terminal, result, ended>>)
  /\ (terminal' # terminal => terminal = "none" /\ terminal' = ending)
  /\ (ended' # ended =>
       ~ended /\ terminal # "none" /\
       UNCHANGED <<offset, cuts, queued, seen, request, terminal, result>>)

TransportChoices ==
  /\ offset \in 0..Len(Payload)
  /\ (terminal # "none" => terminal = ending /\ offset = Len(Payload))
  /\ (ended => terminal # "none")
  /\ ~ENABLED (Next /\ ~TransportStep)
  /\ \A n \in (offset + 1)..Len(Payload):
       (ENABLED (Next /\ offset' = n)) = MayReceive(n)
  /\ (ENABLED (Next /\ terminal' # terminal)) =
       (terminal = "none" /\ offset = Len(Payload) /\ ~CanFill /\
        (ending = "error" \/ request = Idle))
  /\ (ENABLED (Next /\ ended' # ended)) = (~ended /\ terminal # "none")

InitialBytes(e) ==
  /\ ending' = e /\ offset' = 0 /\ cuts' = {} /\ queued' = <<>> /\ seen' = <<>>
  /\ request' = Idle /\ terminal' = "none" /\ result' = "none" /\ ended' = FALSE

\* @ref LLP 0094#b5 @invariant INV-BYTEPREFIX
BytePrefix ==
  /\ (Init => ending \in {"close", "error"} /\ ENABLED (UNCHANGED vars /\ InitialBytes(ending)))
  /\ \A e \in {"close", "error"} : ENABLED (InitialBytes(e) /\ Init')
  /\ ReadChoices /\ TransportChoices
  /\ seen = SubSeq(Payload, 1, Len(seen))
  /\ Len(seen) <= offset
  /\ (IF terminal = "error" THEN queued = <<>>
      ELSE seen \o queued = SubSeq(Payload, 1, offset))
  /\ result = "close" => terminal = "close" /\ seen = Payload
  /\ result = "error" => terminal = "error"

\* @ref LLP 0094#b6
QueueFill ==
  [][ /\ (seen' # seen =>
             /\ CanFill /\ request' = Idle
             /\ Len(seen') - Len(seen) =
                  (IF request[1] <= Len(queued) THEN request[1] ELSE Len(queued)))
      /\ (result' # result => CanFinish /\ result' = terminal)
      /\ (request # Idle /\ request' # request =>
            request' = Idle /\ (seen' # seen \/ result' # result))
    ]_vars

====
