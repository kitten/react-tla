-------------------------- MODULE FlightWireCollections --------------------------
EXTENDS Naturals, Sequences, FiniteSets

CONSTANTS Count, Origins, Fault
VARIABLES origin, arrived, ready, slots
vars == <<origin, arrived, ready, slots>>

Ids == 1..Count
Rows == {"definition", "entries", "members", "path", "map", "set"}
Dependencies(row) ==
  CASE row = "definition" -> {}
    [] row = "map" -> {"entries"}
    [] row = "set" -> {"members"}
    [] OTHER -> {"definition"}

(* The definition may be inline in an outline. Splitting it out here
   models completion of its slots, not an additional wire row. *)
Identity(i) == <<origin, i>>
Payload == <<"fruit", 7>>
Allocation(i) == <<Identity(i), Payload>>
Path == [i \in Ids |-> Allocation(i)]
Entries == [i \in Ids |-> <<Allocation(i), i>>]
Members == [i \in Ids |-> Allocation(Count + 1 - i)]

Read(i, row) ==
  IF Fault = "split" /\ row = "path" THEN <<"clone", i>>
  ELSE IF Fault = "merge" /\ row = "entries" THEN slots["definition"][1]
  ELSE slots["definition"][i]

(* Object equality here is equality of allocation tokens, not content.
   Normal inputs are unique. The fold gives the native constructor result
   even in the mutant where two input keys become one. *)
RECURSIVE Put(_, _, _), BuildMap(_)
Put(xs, pair, i) ==
  IF i > Len(xs) THEN Append(xs, pair)
  ELSE IF xs[i][1][1] = pair[1][1] THEN [xs EXCEPT ![i] = pair]
  ELSE Put(xs, pair, i + 1)
BuildMap(xs) ==
  IF Len(xs) = 0 THEN <<>>
  ELSE Put(BuildMap(SubSeq(xs, 1, Len(xs) - 1)), xs[Len(xs)], 1)

RECURSIVE BuildSet(_)
BuildSet(xs) ==
  IF Len(xs) = 0 THEN <<>>
  ELSE LET previous == BuildSet(SubSeq(xs, 1, Len(xs) - 1))
           last == xs[Len(xs)]
       IN IF \E i \in 1..Len(previous) : previous[i][1] = last[1]
          THEN previous ELSE Append(previous, last)

Input(i, row) == <<Read(i, row), Payload>>

Value(row) ==
  CASE row = "definition" -> [i \in Ids |-> Identity(i)]
    [] row = "entries" ->
      [i \in Ids |-> <<Input(i, row), i>>]
    [] row = "members" ->
      [i \in Ids |-> Input(IF Fault = "reverse" THEN i ELSE Count + 1 - i, row)]
    [] row = "path" -> [i \in Ids |-> Input(i, row)]
    [] row = "map" -> BuildMap(slots["entries"])
    [] row = "set" -> BuildSet(slots["members"])

Init ==
  /\ origin \in Origins
  /\ arrived = {}
  /\ ready = {}
  /\ slots = [row \in Rows |-> <<>>]

Arrive(row) ==
  /\ row \notin arrived
  /\ arrived' = arrived \cup {row}
  /\ UNCHANGED <<origin, ready, slots>>

Initialize(row) ==
  /\ row \in arrived \ ready
  /\ Dependencies(row) \subseteq ready \/ (Fault = "early" /\ row = "map")
  /\ ready' = ready \cup {row}
  /\ slots' = [slots EXCEPT ![row] = Value(row)]
  /\ UNCHANGED <<origin, arrived>>

Next == \E row \in Rows : Arrive(row) \/ Initialize(row)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0096#b2 @invariant INV-WIRE
ReadyInputs ==
  /\ ready \subseteq arrived /\ arrived \subseteq Rows
  /\ "map" \in ready => "entries" \in ready
  /\ "set" \in ready => "members" \in ready
  /\ ready \cap {"entries", "members", "path"} # {} => "definition" \in ready
  /\ \A row \in ready : Dependencies(row) \subseteq ready

(* Canonical observations do not read the modeled input rows or constructor
   result. They use the authored IDs, array content and iteration positions. *)
\* @ref LLP 0096#b1 @invariant INV-WIRE
CollectionRoundTrip ==
  /\ "map" \in ready => slots["map"] = Entries
  /\ "set" \in ready => slots["set"] = Members
  /\ "path" \in ready => slots["path"] = Path

MayInitialize(r) ==
  CASE r = "map" -> "entries" \in ready
    [] r = "set" -> "members" \in ready
    [] OTHER -> r = "definition" \/ "definition" \in ready

SingleStep ==
  /\ UNCHANGED origin
  /\ \/ /\ UNCHANGED <<ready, slots>>
        /\ \E r \in Rows \ arrived : arrived' = {r} \cup arrived
     \/ /\ UNCHANGED arrived
        /\ \E r \in Rows \ ready :
             /\ ready' = {r} \cup ready
             /\ slots' = [slots EXCEPT ![r] = slots'[r]]

\* @ref LLP 0096#b2 @invariant INV-WIRE
CanDrain ==
  /\ ready # Rows => ENABLED (Next /\ vars' # vars)
  /\ \A r \in Rows \ arrived : ENABLED (Arrive(r) /\ Next /\ r \in arrived')
  /\ \A r \in arrived \ ready :
       MayInitialize(r) => ENABLED (Initialize(r) /\ Next /\ r \in ready')
  /\ ~ENABLED (Next /\ ~SingleStep)

\* @ref LLP 0096#b2 @invariant INV-WIRE
Completes == <>(ready = Rows)
=============================================================================
