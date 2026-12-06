-------------------- MODULE FlightDevelopmentResources --------------------
EXTENDS Integers, Sequences

CONSTANTS Channels, Ordinary, Diagnostic, Profiling, Ledger,
          OrdinaryLength, MainDiagnosticLength, DebugDiagnosticLength,
          Occurrences, Fault
VARIABLES value, diagnostic, timing, ledger, lastID, words, pending

vars == <<value, diagnostic, timing, ledger, lastID, words, pending>>
Budget == Ordinary + Diagnostic + Profiling + Ledger
Max(a, b) == IF a >= b THEN a ELSE b
EnvironmentalLength(c) == IF c = "main" THEN MainDiagnosticLength
                                             ELSE DebugDiagnosticLength
LengthCap(c) == Max(IF c = "main" THEN OrdinaryLength ELSE 0,
                    EnvironmentalLength(c))

Init ==
  /\ value = 0 /\ diagnostic = 0 /\ timing = 0 /\ ledger = 0
  /\ lastID = 0
  /\ words = [c \in Channels |-> <<>>]
  /\ pending = {}

Reserve ==
  /\ \/ /\ value < Ordinary
        /\ value' = value + 1
        /\ UNCHANGED <<diagnostic, timing, ledger>>
     \/ /\ diagnostic < Diagnostic
        /\ diagnostic' = diagnostic + 1
        /\ UNCHANGED <<value, timing, ledger>>
     \/ /\ timing < Profiling
        /\ timing' = timing + 1
        /\ UNCHANGED <<value, diagnostic, ledger>>
     \/ /\ ledger < Ledger
        /\ ledger' = ledger + 1
        /\ UNCHANGED <<value, diagnostic, timing>>
  /\ lastID' = IF Fault = "skip ledger" /\ ledger' # ledger
               THEN lastID ELSE lastID + 1
  /\ UNCHANGED <<words, pending>>

\* Every occurrence supplies later input to its own channel. -1 is newline-framed.
\* It is not a reservation, nor does it have to spend a reservation.
AppendFrame(c, n) ==
  /\ Len(words[c]) < Occurrences
  /\ words' = [words EXCEPT ![c] = Append(@, n)]
  /\ LET remaining == IF Fault = "global successor" THEN {} ELSE pending \ {c}
     IN pending' = IF n = 0 THEN remaining \cup {c} ELSE remaining
  /\ UNCHANGED <<value, diagnostic, timing, ledger, lastID>>

Next ==
  \/ Reserve
  \/ \E c \in Channels :
       \/ AppendFrame(c, -1)
       \/ AppendFrame(c, 0)
       \/ AppendFrame(c, EnvironmentalLength(c))
       \/ c = "main" /\ AppendFrame(c, OrdinaryLength)
       \/ /\ Fault = "pooled length"
          /\ AppendFrame(c, OrdinaryLength + EnvironmentalLength(c))

Spec == Init /\ [][Next]_vars

\* @ref LLP 0109#b1 @invariant INV-DEVFLIGHTIDS
ReservationAccounting ==
  /\ lastID = value + diagnostic + timing + ledger
  /\ lastID \in 0..Budget

\* @ref LLP 0109#b2 @invariant INV-DEVFLIGHTLENGTHS
LengthAccounting ==
  \A c \in Channels : \A i \in 1..Len(words[c]) :
     words[c][i] \in {-1} \cup (0..LengthCap(c))

\* @ref LLP 0109#b3 @invariant INV-DEVFLIGHTSUFFIX
SuccessorAccounting ==
  pending = {c \in Channels : IF Len(words[c]) = 0 THEN FALSE
                             ELSE words[c][Len(words[c])] = 0}

=============================================================================
