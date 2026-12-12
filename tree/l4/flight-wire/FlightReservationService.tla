---- MODULE FlightReservationService ----
EXTENDS Naturals, Sequences

VARIABLE s

Original == 1
Reserved == 2
Definition == 3
Later == 4
Copy == 5
Rows == {Original, Reserved, Definition, Later, Copy}
Absent == 0

Init ==
  \E demandAt \in {1, 2} :
    s = [demandAt |-> demandAt, demanded |-> FALSE,
         published |-> <<>>, received |-> <<>>,
         parentRef |-> Reserved, target |-> Definition,
         initialized |-> {}, outer |-> Absent, inner |-> Absent,
         forwarded |-> Absent, original |-> Absent, later |-> Absent,
         copy |-> Absent]

Members(word) == {word[i] : i \in 1 .. Len(word)}
Published == Members(s.published)
Received == Members(s.received)

Publish(row) ==
  /\ row \in Rows \ Published
  /\ (row = Reserved => Original \in Published)
  /\ (row = Later => Reserved \in Published)
  /\ s' = [s EXCEPT !.published = Append(@, row)]

Receive ==
  /\ (s.demandAt = 1 => s.demanded)
  /\ Len(s.received) < Len(s.published)
  /\ s' = [s EXCEPT !.received = Append(@, s.published[Len(@) + 1])]

Demand ==
  /\ ~s.demanded
  /\ IF s.demandAt = 1 THEN s.received = <<>> ELSE Received = Rows
  /\ s' = [s EXCEPT !.demanded = TRUE]

Initialize(row) ==
  /\ row \in ({Definition, Copy} \cap Received) \ s.initialized
  /\ s' = [s EXCEPT !.initialized = @ \cup {row}]

LookupOriginal ==
  /\ s.demanded /\ Original \in Received /\ s.outer = Absent
  /\ s' = [s EXCEPT !.outer = s.parentRef]

LookupForward ==
  /\ s.outer \in Received /\ s.inner = Absent
  /\ s' = [s EXCEPT !.inner = s.target]

ResolveForward ==
  /\ s.inner \in s.initialized /\ s.forwarded = Absent
  /\ s' = [s EXCEPT !.forwarded = s.inner]

ResolveOriginal ==
  /\ s.forwarded # Absent /\ s.original = Absent
  /\ s' = [s EXCEPT !.original = s.forwarded]

ObserveLater ==
  /\ s.demanded /\ Later \in Received /\ s.target \in s.initialized
  /\ s.later = Absent
  /\ s' = [s EXCEPT !.later = s.target]

ObserveCopy ==
  /\ s.demanded /\ Copy \in s.initialized /\ s.copy = Absent
  /\ s' = [s EXCEPT !.copy = Copy]

Next ==
  \/ \E row \in Rows : Publish(row) \/ Initialize(row)
  \/ Receive \/ Demand \/ LookupOriginal \/ LookupForward
  \/ ResolveForward \/ ResolveOriginal \/ ObserveLater \/ ObserveCopy

Spec ==
  /\ Init /\ [][Next]_s
  /\ \A row \in Rows : WF_s(Publish(row))
  /\ WF_s(Receive) /\ WF_s(Demand)
  /\ \A row \in {Definition, Copy} : WF_s(Initialize(row))
  /\ WF_s(LookupOriginal) /\ WF_s(LookupForward)
  /\ WF_s(ResolveForward) /\ WF_s(ResolveOriginal)
  /\ WF_s(ObserveLater) /\ WF_s(ObserveCopy)

Before(word, first, second) ==
  \A i \in 1 .. Len(word) : word[i] = second =>
    \E j \in 1 .. i - 1 : word[j] = first

Witness == "off"

\* @ref LLP 0283#b1
PublicationAndReceipt ==
  /\ s.parentRef = Reserved /\ s.target = Definition
  /\ Published \subseteq Rows
  /\ \A i, j \in 1 .. Len(s.published) : i # j => s.published[i] # s.published[j]
  /\ Before(s.published, Original, Reserved)
  /\ Before(s.published, Reserved, Later)
  /\ s.received = SubSeq(s.published, 1, Len(s.received))

\* @ref LLP 0283#b2
Readiness ==
  /\ (s.demandAt = 1 /\ Received # {} => s.demanded)
  /\ (s.demandAt = 2 /\ s.demanded => Received = Rows)
  /\ s.initialized \subseteq ({Definition, Copy} \cap Received)
  /\ (s.outer # Absent => s.demanded /\ Original \in Received /\ s.outer = Reserved)
  /\ (s.inner # Absent => s.outer = Reserved /\ Reserved \in Received /\ s.inner = Definition)
  /\ (s.forwarded # Absent => s.forwarded = s.inner /\ s.inner \in s.initialized)
  /\ (s.original # Absent => s.original = s.forwarded /\ s.forwarded # Absent)
  /\ (s.later # Absent => s.demanded /\ Later \in Received /\ Definition \in s.initialized)
  /\ (s.copy # Absent => s.demanded /\ Copy \in s.initialized)

\* @ref LLP 0283#b3
Identity ==
  /\ s.original \in {Absent, Definition}
  /\ s.later \in {Absent, Definition}
  /\ s.copy \in {Absent, Copy}

\* @ref LLP 0283#b3
StableObservations ==
  [][ /\ (s.original # Absent => s.original' = s.original)
      /\ (s.later # Absent => s.later' = s.later)
      /\ (s.copy # Absent => s.copy' = s.copy) ]_s

\* @ref LLP 0283#b4
Service ==
  <> (Received = Rows /\ s.demanded /\ s.original # Absent
                      /\ s.later # Absent /\ s.copy # Absent)

\* @ref LLP 0283#b4
ExcludeWitness ==
  CASE Witness = "outer-waits" ->
         ~(s.demandAt = 1 /\ s.outer = Reserved /\ Reserved \notin Received)
    [] Witness = "inner-waits-receipt" ->
         ~(s.demandAt = 1 /\ s.inner = Definition /\ Definition \notin Received)
    [] Witness = "inner-waits-init" ->
         ~(s.demandAt = 2 /\ s.inner = Definition /\ Definition \notin s.initialized)
    [] Witness = "copy-after-original" ->
         ~(s.original = Definition /\ s.copy # Absent)
    [] OTHER -> TRUE
====
