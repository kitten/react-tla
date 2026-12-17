---- MODULE TraceProducerWord ----
EXTENDS FlightWordCertificate
CONSTANT Words
VARIABLE idx
Word == Words[idx]
Start == Init /\ idx \in DOMAIN Words
Step ==
  /\ UNCHANGED idx
  /\ IF walked = {} THEN WalkRoot
     ELSE IF Len(mainW) < Len(Word)
          THEN IF Word[Len(mainW) + 1].kind = "sym" THEN FlushImp ELSE FlushReg
          ELSE FALSE

\* @ref LLP 0134#b10
ProducerWord ==
  /\ ReservationConserved /\ FramingAdmitted /\ InstallBeforeRead
  /\ mainW = SubSeq(Word, 1, Len(mainW))
  /\ IF Closed THEN mainW = Word ELSE ENABLED Step
====
