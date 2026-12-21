---- MODULE FlightQuiescentRender ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Slots, Fault
VARIABLES input, context, reveal, received, committed, host
vars == <<input, context, reveal, received, committed, host>>

Sides == 1..2
Positions == 1..Slots
Bits == 0..1
None == <<>>

(* Independent raw representatives of a single completed value. The raw
   token is allocation-local, not a test of aliasing within a graph. *)
Decoded(i) == [label |-> input.label, slots |-> input.slots,
               token |-> i, diagnostic |-> i]
Allowed(d) == <<d.label, d.slots>>

View(c, obs) ==
  LET cells == IF Fault = "fixed arity" THEN 1..2 ELSE DOMAIN obs[2]
  IN <<"section", c, <<"h1", obs[1]>>,
       [j \in cells |-> <<"span", j, obs[2][j]>>]>>

Init ==
  /\ input \in [label: Bits, slots: [Positions -> Bits]]
  /\ context \in Bits
  /\ reveal = [i \in Sides |-> <<>>]
  /\ received = [i \in Sides |-> FALSE]
  /\ committed = [i \in Sides |-> FALSE]
  /\ host = [i \in Sides |-> None]

Publish(i) ==
  /\ \E j \in Positions:
       /\ j \notin {reveal[i][k] : k \in DOMAIN reveal[i]}
       /\ reveal' = [reveal EXCEPT ![i] = Append(@, j)]
  /\ UNCHANGED <<input, context, received, committed, host>>

Complete(i) ==
  /\ ~received[i]
  /\ Len(reveal[i]) = Slots
  /\ received' = [received EXCEPT ![i] = TRUE]
  /\ UNCHANGED <<input, context, reveal, committed, host>>

Render(i) ==
  /\ received[i] /\ ~committed[i]
  /\ LET d == Decoded(i)
         tree == View(context, Allowed(d))
     IN host' = [host EXCEPT ![i] =
          CASE Fault = "history" -> <<tree, reveal[i]>>
            [] Fault = "identity" -> <<tree, d.token>>
            [] Fault = "diagnostic" -> <<tree, d.diagnostic>>
            [] OTHER -> tree]
  /\ committed' = [committed EXCEPT ![i] = TRUE]
  /\ UNCHANGED <<input, context, reveal, received>>

Next == \E i \in Sides: Publish(i) \/ Complete(i) \/ Render(i)
Spec == Init /\ [][Next]_vars /\ \A i \in Sides: WF_vars(Render(i))

\* @ref LLP 0111#b1 @invariant INV-QUIESCENTOBSERVATIONS
Observations ==
  /\ Decoded(1).token # Decoded(2).token
  /\ Decoded(1).diagnostic # Decoded(2).diagnostic
  /\ \A i \in Sides: received[i] =>
       Allowed(Decoded(i)) = <<input.label, input.slots>>
  /\ (\A i \in Sides: received[i]) => Allowed(Decoded(1)) = Allowed(Decoded(2))

\* @ref LLP 0111#b2 @invariant INV-QUIESCENTTREE
FinalTree == \A i \in Sides: committed[i] =>
  /\ received[i]
  /\ host[i] = <<"section", context, <<"h1", input.label>>,
                [j \in Positions |-> <<"span", j, input.slots[j]>>]>>

\* @ref LLP 0111#b3 @invariant INV-QUIESCENTCONGRUENCE
SameTree == (\A i \in Sides: committed[i]) => host[1] = host[2]

\* Compare the actual driver with one independent choice on either side.
\* FinalTree determines the host of each commit from the fixed inputs.
Progress == <<input, context, reveal, received, committed>>
Options(i) ==
  LET unseen == Positions \ {reveal[i][k] : k \in DOMAIN reveal[i]}
  IN CASE unseen # {} ->
            {<<input, context, [reveal EXCEPT ![i] = Append(@, j)], received, committed>> :
              j \in unseen}
       [] ~received[i] ->
            {<<input, context, reveal, [received EXCEPT ![i] = TRUE], committed>>}
       [] ~committed[i] ->
            {<<input, context, reveal, received, [committed EXCEPT ![i] = TRUE]>>}
       [] OTHER -> {}

\* @ref LLP 0111#b4
IndependentService ==
  /\ \A i \in Sides: ~committed[i] => host[i] = None
  /\ LET choices == UNION {Options(i) : i \in Sides}
     IN /\ \A target \in choices: ENABLED (Next /\ Progress' = target)
        /\ ~ENABLED (Next /\ Progress' \notin choices)

\* @ref LLP 0111#b4
OwedRender == \A i \in Sides: received[i] ~> committed[i]
====
