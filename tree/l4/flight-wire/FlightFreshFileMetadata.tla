---------------------- MODULE FlightFreshFileMetadata ----------------------
EXTENDS FlightConstructorValues

VARIABLES profile, demand, word, outcome

Metadata == [original |-> <<"authored.txt", "123">>,
             changed |-> <<"other.txt", "456">>]
Profiles == DOMAIN Metadata
Timestamps == [early |-> "1797019945043", late |-> "1797019945088"]

Blob == BlobValue("application/octet-stream", <<1, 58, 2, 44>>)
File == FileValue("text/plain", <<4, 10, 5>>)
WithMetadata(file, fields) == file \o fields
Form(file) == <<<<"dup", StringValue(<<945>>)>>, <<"other", StringValue(<<>>)>>,
                <<"dup", file>>, <<"dup", StringValue(<<969>>)>> >>
Root(form) == <<Blob, Blob, form>>
Authored(p) == Root(Form(WithMetadata(File, Metadata[p])))

\* The recipe retains the ordered entries and ordered Blob parts.
Encode(root) ==
  LET entries == root[3]
      file == entries[3][2]
      recipe == <<"blob", file[2], <<SubSeq(file[3], 1, 2), SubSeq(file[3], 3, 3)>>>>
  IN [root EXCEPT ![3][3][2] = recipe]

\* The File inserted by two-argument append comes from the decoded Blob.
Receive(recipe, timestamp) ==
  LET input == recipe[3][3][2]
      file == FileValue(input[2], Flatten(input[3]))
  IN [recipe EXCEPT ![3][3][2] = WithMetadata(file, <<"blob", timestamp>>)]

FileFields(root) == SubSeq(root[3][3][2], 4, 5)
Content(root) == [root EXCEPT ![3][3][2] = SubSeq(@, 1, 3)]

Init ==
  /\ profile \in Profiles
  /\ demand \in DOMAIN Timestamps
  /\ word = Encode(Authored(profile))
  /\ outcome = Receive(word, Timestamps[demand])

Next == UNCHANGED <<profile, demand, word, outcome>>

\* @ref LLP 0285#b1
ProducerOmission ==
  /\ FileFields(Authored("original")) # FileFields(Authored("changed"))
  /\ word = Encode(Authored("original"))
  /\ word = Encode(Authored("changed"))
  /\ Len(word[3][3][2]) = 3

\* @ref LLP 0285#b2
ReceiverGeneration ==
  FileFields(outcome) = <<"blob", Timestamps[demand]>>

\* @ref LLP 0285#b3
OrderedContent ==
  Content(outcome) = Content(Authored(profile))

\* @ref LLP 0285#b4
LiteralComparisons ==
  LET authored == FileFields(Authored(profile))
      received == FileFields(outcome)
      otherDemand == IF demand = "early" THEN "late" ELSE "early"
      replay == Receive(word, Timestamps[otherDemand])
      replayFields == FileFields(replay)
  IN /\ authored[1] # received[1]
     /\ authored[2] # received[2]
     /\ Authored(profile) # outcome
     /\ received[1] = replayFields[1]
     /\ received[2] # replayFields[2]
     /\ Content(outcome) = Content(replay)
     /\ outcome # replay
=============================================================================
