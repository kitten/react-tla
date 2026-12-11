------------------------ MODULE FlightRejectingXOwed ------------------------
EXTENDS FlightRejectingXReceipt
CONSTANTS EmptyControl, DriverFault
ASSUME N = 2 /\ DA = 2 /\ DB = 1 /\ Accepting = FALSE

VARIABLES pipeTime, eof, seen
v == <<vars, pipeTime, eof, seen>>

Y1 == Item(1)
Y2 == Item(2)
Word == IF pipeTime = "prompt" THEN <<X, Root, Y1, Y2, E>>
        ELSE <<X, Root, Y1, E, Y2>>
ReadersDone == [r \in Readers |-> D(r)]

Start ==
  /\ Init
  /\ pipeTime \in (IF EmptyControl THEN {"late"} ELSE {"prompt", "late"})
  /\ eof = FALSE
  /\ seen = [r \in Readers |-> <<>>]

\* The first pass flushes the head in prompt mode. Late pipe can flush
\* only after all reactions have queued their rows (LLP 0138 B3-B5).
Queue ==
  /\ (pipeTime = "late" \/ wire # <<>>)
  /\ Produce
  /\ UNCHANGED <<pipeTime, eof, seen>>

Submit ==
  /\ IF wire = <<>> THEN
       IF pipeTime = "prompt" THEN wire' = <<X, Root>> ELSE prod = N + 1
     ELSE TRUE
  /\ Flush
  /\ wire' = SubSeq(Word, 1, Len(wire'))
  /\ UNCHANGED <<pipeTime, eof, seen>>

Receive ==
  /\ IF EmptyControl THEN DispatchServed ELSE Dispatch
  /\ ~(DriverFault = "strand row" /\ FinalOwed)
  /\ UNCHANGED <<pipeTime, eof, seen>>

\* Finished receipt enables the post-EOF program in the two audited runs.
\* The empty-row control withholds final dispatch even though input ends.
EndInput ==
  /\ ~eof
  /\ IF EmptyControl THEN FinalOwed ELSE Complete
  /\ eof' = TRUE
  /\ UNCHANGED <<vars, pipeTime, seen>>

\* LLP 0141 B3/B8: direct then on a settled chunk with both functions.
\* The matching callback records once and returns within the same action.
Read ==
  /\ eof
  /\ \E r \in Readers :
       /\ Call(r)
       /\ LET binding == bind'[r][calls'[r]]
              delivered == IF binding = 0 THEN Done ELSE buf'[binding]
          IN seen' = [seen EXCEPT ![r] =
               IF DriverFault = "omit delivery" THEN @ ELSE Append(@, delivered)]
  /\ UNCHANGED <<pipeTime, eof>>

Step == Queue \/ Submit \/ Receive \/ EndInput \/ Read
OwedSpec ==
  /\ Start /\ [][Step]_v
  /\ WF_v(Queue) /\ WF_v(Submit) /\ WF_v(Receive) /\ WF_v(EndInput)
  /\ (DriverFault # "omit demand" => WF_v(Read))

Expected(r) ==
  IF r = "B" THEN <<Y1>>
  ELSE <<Y1, IF pipeTime = "prompt" THEN Y2 ELSE Rej>>

\* @ref LLP 0272#b2
AuditedObservations ==
  \A r \in Readers :
    /\ seen[r] = SubSeq(Expected(r), 1, calls[r])
    /\ \A i \in Sites(r) : Obs(r, i) = seen[r][i]

\* @ref LLP 0272#b3
IssuedDelivery ==
  \A r \in Readers : \A i \in 1 .. D(r) :
    (i \in Sites(r)) ~> [](i \in 1 .. Len(seen[r]))

\* @ref LLP 0272#b3
ProgramCompletes == <>[](eof /\ calls = ReadersDone /\
                         \A r \in Readers : seen[r] = Expected(r))

\* @ref LLP 0272#b3
DispatchBoundary ==
  <>[](/\ wire = Word
       /\ owed = (IF pipeTime = "prompt" THEN 0 ELSE 1)
       /\ IF EmptyControl
          THEN FinalOwed /\ closed /\ itemsIn = 1 /\ Len(buf) = F
          ELSE Complete /\ CompleteSettles
               /\ (owed = 1 => buf[F + 1] = Y2))
=============================================================================
