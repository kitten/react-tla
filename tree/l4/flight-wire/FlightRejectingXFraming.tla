---------------------- MODULE FlightRejectingXFraming ----------------------
EXTENDS Naturals, Sequences, FiniteSets

VARIABLES profile, published, received, dispatched, ended
vars == <<profile, published, received, dispatched, ended>>

Words ==
  [surplus   |-> <<4, 24, 28, 57>>,
   promptPipe |-> <<4, 24, 4111, 4118, 4147>>,
   latePipe  |-> <<4, 24, 4111, 4140, 4147>>]
Ends == Words[profile]
Entries == 1 .. Len(Ends)
Ordinals == [i \in Entries |-> i]
Limits == {Ends[i] : i \in Entries}
Total == Ends[Len(Ends)]
EntryStart(i) == IF i = 1 THEN 0 ELSE Ends[i - 1]

\* Each boundary is exact. Represent a nonempty strict interior by its
\* first offset. Positive offers wholly within one interior project to stutters.
Cuts == {0} \cup Limits \cup
  {EntryStart(i) + 1 : i \in {j \in Entries : EntryStart(j) + 1 < Ends[j]}}

Init ==
  /\ profile \in DOMAIN Words
  /\ published = 0
  /\ received = 0
  /\ dispatched = <<>>
  /\ ended = FALSE

Publish ==
  /\ ~ended
  /\ published < Total
  /\ published' = Ends[Cardinality({p \in Limits : p <= published}) + 1]
  /\ UNCHANGED <<profile, received, dispatched, ended>>

Crossed(stop) ==
  LET first == 1 + Cardinality({i \in Entries : Ends[i] <= received})
      last == Cardinality({i \in Entries : Ends[i] <= stop})
  IN SubSeq(Ordinals, first, last)

Offer ==
  /\ ~ended
  /\ \E stop \in Cuts :
       /\ received < stop
       /\ stop <= published
       /\ received' = stop
       /\ dispatched' = dispatched \o Crossed(stop)
  /\ UNCHANGED <<profile, published, ended>>

EndInput ==
  /\ ~ended
  /\ received = Total
  /\ ended' = TRUE
  /\ UNCHANGED <<profile, published, received, dispatched>>

Next == Publish \/ Offer \/ EndInput
Spec ==
  /\ Init /\ [][Next]_vars
  /\ WF_vars(Publish) /\ WF_vars(Offer) /\ WF_vars(EndInput)

\* @ref LLP 0277#b1
PrefixBounds ==
  /\ published \in {0} \cup Limits
  /\ received \in Cuts
  /\ received <= published

\* @ref LLP 0277#b2
DispatchBoundary ==
  /\ 1 .. Len(dispatched) = {i \in Entries : Ends[i] <= received}
  /\ \A i \in 1 .. Len(dispatched) : dispatched[i] = i

\* @ref LLP 0277#b2
EndBoundary == ended => received = Total /\ dispatched = Ordinals

\* @ref LLP 0277#b3
CompleteWord == <>ended
=============================================================================
