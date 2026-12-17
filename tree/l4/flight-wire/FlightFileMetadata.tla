---- MODULE FlightFileMetadata ----
\* React bd1b10d8245dafb4aa78bd459ea546464fd0faa0.
EXTENDS FlightFreshFileMetadata

\* Substitute the actual decimal clock readings for each replay. The
\* checked profiles use the separated samples recorded in LLP 0285.
CONSTANTS Focus, EarlyClock, LateClock
VARIABLE authored
Clocks == [early |-> EarlyClock, late |-> LateClock]
Other == IF demand = "early" THEN "late" ELSE "early"
Received == FileFields(outcome)
SameWord == Receive(word, Clocks[Other])

Capture ==
  /\ profile \in Profiles
  /\ Focus = "all" \/ profile = "original"
  /\ demand \in DOMAIN Clocks
  /\ authored = Authored(profile)
  /\ word = Encode(authored)
  /\ outcome = Receive(word, Clocks[demand])

Keep == UNCHANGED <<profile, demand, authored, word, outcome>>

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
ReceiverName ==
  /\ Received[1] = "blob"
  /\ Received[1] # FileFields(authored)[1]
  /\ Received[1] = FileFields(SameWord)[1]

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
ReceiverClock ==
  /\ Received[2] = Clocks[demand]
  /\ Received[2] # FileFields(authored)[2]
  /\ Received[2] # FileFields(SameWord)[2]
  /\ outcome # SameWord

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
PayloadKept ==
  /\ ProducerOmission
  /\ OrderedContent
  /\ Content(outcome) = Content(SameWord)

\* @ref LLP 0245#b3 @invariant INV-FILEMETA
AuthoredRetained ==
  /\ authored = Authored(profile)
  /\ FileFields(authored) = Metadata[profile]
  /\ authored # outcome
====
