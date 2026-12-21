------------------------- MODULE FlightWarningReplay -------------------------
EXTENDS Naturals, Sequences

CONSTANTS Warnings, ReplayModes, Fault
ASSUME /\ Warnings \in Nat
       /\ ReplayModes \subseteq BOOLEAN /\ ReplayModes # {}
       /\ Fault \in {"none", "missing text", "early warning"}

VARIABLES replay, cursor, definitions, dispatched, calls, tail, ordinary, value
vars == <<replay, cursor, definitions, dispatched, calls, tail, ordinary, value>>

Owner(i) == <<"owner", i>>
Text(i) == <<"frame text", i>>
Stack(i) == <<"stack", i>>
Argument(i) == <<"argument text", i>>
Warning(i) == <<"warning", i>>
Needs(i) == {Owner(i), Text(i), Stack(i), Argument(i)}

Batch(i) ==
  CASE i = 1 /\ Fault = "missing text" ->
         <<Owner(i), Stack(i), Argument(i), Warning(i)>>
    [] i = 1 /\ Fault = "early warning" ->
         <<Owner(i), Text(i), Stack(i), Warning(i), Argument(i)>>
    [] OTHER -> <<Owner(i), Text(i), Stack(i), Argument(i), Warning(i)>>

RECURSIVE Input(_)
Input(n) == IF n = 0 THEN <<>> ELSE Input(n - 1) \o Batch(n)
Rows == Input(Warnings)

Init ==
  /\ replay \in ReplayModes
  /\ cursor = 0 /\ definitions = {} /\ dispatched = <<>> /\ calls = <<>>
  /\ tail = FALSE /\ ordinary = 0 /\ value = FALSE

Diagnostic ==
  /\ cursor < Len(Rows)
  /\ cursor' = cursor + 1
  /\ LET row == Rows[cursor + 1]
         i == row[2]
     IN IF row = Warning(i)
          THEN /\ dispatched' = Append(dispatched, i)
               /\ UNCHANGED definitions
               /\ IF replay
                    THEN IF ~tail /\ Needs(i) \subseteq definitions
                           THEN /\ calls' = Append(calls, i) /\ UNCHANGED tail
                           ELSE /\ tail' = TRUE /\ UNCHANGED calls
                    ELSE UNCHANGED <<calls, tail>>
          ELSE /\ definitions' = definitions \cup {row}
               /\ UNCHANGED <<dispatched, calls, tail>>
  /\ UNCHANGED <<replay, ordinary, value>>

OrdinaryRow ==
  /\ ordinary < 2 /\ ordinary' = ordinary + 1
  /\ UNCHANGED <<replay, cursor, definitions, dispatched, calls, tail, value>>

Publish ==
  /\ ordinary = 2 /\ ~value /\ value' = TRUE
  /\ UNCHANGED <<replay, cursor, definitions, dispatched, calls, tail, ordinary>>

Next == Diagnostic \/ OrdinaryRow \/ Publish
Spec == Init /\ [][Next]_vars

\* @ref LLP 0115#b4 @invariant INV-WARNING-VALUE
OrdinaryValue ==
  /\ ~ENABLED (Next /\ ordinary' # ordinary /\ ordinary' # 1 + ordinary)
  /\ value => ordinary = 2
  /\ (~value /\ ordinary = 2) => ENABLED (Publish /\ Next /\ value')
  /\ ordinary < 2 => ENABLED (OrdinaryRow /\ Next /\ ordinary' = 1 + ordinary)

\* @ref LLP 0115#b4 @invariant INV-WARNING-INLINE
InlineReplay ==
  /\ ~ENABLED (Next /\ cursor' # cursor /\ cursor' # 1 + cursor)
  /\ (cursor < Len(Rows) => ENABLED (Diagnostic /\ Next /\ cursor' = 1 + cursor))
  /\ ~tail
  /\ calls = (IF replay THEN dispatched ELSE <<>>)
  /\ dispatched = [i \in 1..Len(dispatched) |-> i]
  /\ cursor = Len(Rows) => Len(dispatched) = Warnings
=============================================================================
