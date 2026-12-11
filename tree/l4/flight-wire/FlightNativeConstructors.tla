---------------------- MODULE FlightNativeConstructors ----------------------
EXTENDS Naturals, FiniteSets, FlightConstructorValues

CONSTANT Nonempty
VARIABLES reads, done, word, received, closed, eof, demanded, built, observed
vars == <<reads, done, word, received, closed, eof, demanded, built, observed>>

Readers == 1..3
Slots == 1..4
BlobParts == IF Nonempty THEN <<<<1, 58>>, <<2, 44>>>> ELSE <<>>
Inputs(r) == IF r = 3 THEN <<<<4, 10>>, <<5>>>> ELSE BlobParts
Mime(r) == IF r = 3 THEN "text/plain" ELSE "application/octet-stream"
PartRow(r, i, bytes) == <<"o", r, i, bytes>>
Holder(r, n) == <<"B", r, Mime(r), [i \in 1..n |-> i]>>
Root == <<"root", 1, 2, 4>>
FormEntries == <<<<"dup", StringValue("alpha")>>, <<"other", StringValue("")>>,
                 <<"dup", <<"constructor", 3>>>>, <<"dup", StringValue("omega")>>>>
Form == <<"K", FormEntries>>
Prelude == <<Form, Root>>
Batch(r, parts) ==
  [i \in 1..Len(parts) |-> PartRow(r, i, parts[i])] \o <<Holder(r, Len(parts))>>
Empty == <<>>

Init ==
  /\ reads = [r \in Readers |-> Empty]
  /\ done = {}
  /\ word = Empty
  /\ received = 0
  /\ closed = FALSE
  /\ eof = FALSE
  /\ demanded = FALSE
  /\ built = [s \in Slots |-> Empty]
  /\ observed = Empty

Start ==
  /\ word = Empty
  /\ word' = Prelude
  /\ UNCHANGED <<reads, done, received, closed, eof, demanded, built, observed>>

ReadPart(r) ==
  /\ word # Empty
  /\ Len(reads[r]) < Len(Inputs(r))
  /\ reads' = [reads EXCEPT ![r] = Append(@, Inputs(r)[Len(@) + 1])]
  /\ UNCHANGED <<done, word, received, closed, eof, demanded, built, observed>>

ReadDone(r) ==
  /\ word # Empty
  /\ Len(reads[r]) = Len(Inputs(r))
  /\ r \notin done
  /\ done' = done \cup {r}
  /\ UNCHANGED <<reads, word, received, closed, eof, demanded, built, observed>>

Has(rows, row) == \E i \in DOMAIN rows: rows[i] = row
Publish(r) ==
  /\ r \in done
  /\ ~Has(word, Holder(r, Len(reads[r])))
  /\ word' = word \o Batch(r, reads[r])
  /\ UNCHANGED <<reads, done, received, closed, eof, demanded, built, observed>>

Close ==
  /\ ~closed
  /\ \A r \in Readers: Has(word, Holder(r, Len(Inputs(r))))
  /\ closed' = TRUE
  /\ UNCHANGED <<reads, done, word, received, eof, demanded, built, observed>>

Deliver ==
  /\ received < Len(word)
  /\ received' = received + 1
  /\ UNCHANGED <<reads, done, word, closed, eof, demanded, built, observed>>

End ==
  /\ closed /\ received = Len(word) /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<reads, done, word, received, closed, demanded, built, observed>>

Demand ==
  /\ ~demanded
  /\ demanded' = TRUE
  /\ UNCHANGED <<reads, done, word, received, closed, eof, built, observed>>

Seen == SubSeq(word, 1, received)
BuildBlob(r) ==
  /\ demanded /\ Has(Seen, Root) /\ built[r] = Empty
  /\ \E j \in DOMAIN Seen:
       LET holder == Seen[j] IN
       /\ holder[1] = "B"
       /\ holder[2] = r
       /\ LET inputs == holder[4] IN
          \E pos \in [DOMAIN inputs -> 1..(j - 1)]:
            /\ \A i \in DOMAIN inputs:
                 /\ Seen[pos[i]][1] = "o"
                 /\ Seen[pos[i]][2] = r
                 /\ Seen[pos[i]][3] = inputs[i]
            /\ LET bytes == Flatten([i \in DOMAIN inputs |-> Seen[pos[i]][4]])
                   value == BlobValue(holder[3], bytes)
               IN built' = [built EXCEPT ![r] = <<r, value>>]
  /\ UNCHANGED <<reads, done, word, received, closed, eof, demanded, observed>>

BuildForm ==
  /\ demanded /\ Has(Seen, Form) /\ built[3] # Empty /\ built[4] = Empty
  /\ LET recipe == Form[2]
         entries == [i \in DOMAIN recipe |->
           IF recipe[i][2][1] = "constructor"
           THEN LET input == built[recipe[i][2][2]][2] IN
                <<recipe[i][1], FileValue(input[2], input[3])>>
           ELSE recipe[i]]
     IN built' = [built EXCEPT ![4] = <<4, entries>>]
  /\ UNCHANGED <<reads, done, word, received, closed, eof, demanded, observed>>

Grant ==
  /\ demanded /\ observed = Empty /\ Has(Seen, Root)
  /\ \A i \in 2..Len(Root): built[Root[i]] # Empty
  /\ observed' = [i \in 1..3 |-> built[Root[i + 1]]]
  /\ UNCHANGED <<reads, done, word, received, closed, eof, demanded, built>>

Next ==
  Start \/ (\E r \in Readers: ReadPart(r) \/ ReadDone(r) \/ Publish(r) \/ BuildBlob(r))
  \/ Close \/ Deliver \/ End \/ Demand \/ BuildForm \/ Grant
  \/ (eof /\ demanded /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0098#b4 @invariant INV-WIRE
ReadDelivery ==
  /\ \A r \in Readers:
       /\ reads[r] = SubSeq(Inputs(r), 1, Len(reads[r]))
       /\ Has(word, Holder(r, Len(Inputs(r)))) => r \in done
       /\ \A i \in DOMAIN Inputs(r):
            Has(word, Holder(r, Len(Inputs(r)))) =>
              Has(word, PartRow(r, i, Inputs(r)[i]))
  /\ closed => \A r \in Readers: Has(word, Holder(r, Len(Inputs(r))))
  /\ received <= Len(word)
  /\ eof => closed /\ received = Len(word)
  /\ \A r \in Readers:
       built[r] # Empty => Has(Seen, Holder(r, Len(Inputs(r))))

ExpectedBlob == BlobValue("application/octet-stream",
                         IF Nonempty THEN <<1, 58, 2, 44>> ELSE Empty)
ExpectedFile == FileValue("text/plain", <<4, 10, 5>>)
ExpectedForm == <<<<"dup", StringValue("alpha")>>, <<"other", StringValue("")>>,
                   <<"dup", ExpectedFile>>, <<"dup", StringValue("omega")>>>>

\* @ref LLP 0098#b5 @invariant INV-WIRE
Payload ==
  /\ \A r \in 1..2: built[r] # Empty => built[r][2] = ExpectedBlob
  /\ built[3] # Empty => built[3][2] = BlobValue("text/plain", <<4, 10, 5>>)
  /\ built[4] # Empty => built[4][2] = ExpectedForm
  /\ observed # Empty => [i \in 1..3 |-> observed[i][2]] =
                           <<ExpectedBlob, ExpectedBlob, ExpectedForm>>

\* @ref LLP 0098#b5 @invariant INV-WIRE
Identity ==
  observed # Empty => [i \in 1..3 |-> observed[i][1]] = <<1, 2, 4>>

\* @ref LLP 0098#b4 @invariant INV-WIRE
Complete == <>(eof /\ observed # Empty)
==============================================================================
