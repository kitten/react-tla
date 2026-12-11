------------------------- MODULE FlightRootBlobCallbacks ---------------------
EXTENDS FlightIteratorCallbacks

ASSUME RootBlobWord /\ Focus = 2

VARIABLES receipts, granted
cb == <<vars, receipts, granted>>

Rows == {"X", "root", "q", "direct-def", "direct", "result-def", "result", "Y1", "Y2", "C"}
Blocked ==
  CASE "direct-def" \in receipts /\ "direct" \notin receipts -> {"direct"}
    [] "result-def" \in receipts /\ "result" \notin receipts -> {"result"}
    [] OTHER -> Rows
Enabled(r) ==
  /\ r \notin receipts /\ r \in Blocked
  /\ CASE r = "X" -> TRUE
       [] r = "root" -> "X" \in receipts
       [] r = "direct" -> "direct-def" \in receipts
       [] r = "result" -> "result-def" \in receipts
       [] r = "result-def" -> "q" \in receipts
       [] r = "Y2" -> "Y1" \in receipts
       [] r = "C" -> "Y2" \in receipts
       [] OTHER -> "root" \in receipts

BlobInit == Init /\ receipts = {} /\ granted = FALSE

Receive(r) ==
  /\ Enabled(r)
  /\ receipts' = receipts \cup {r}
  /\ granted' = (granted \/ r = "direct")
  /\ CASE r = "root" -> Root
       [] r \in {"Y1", "Y2", "C"} -> Fill
       [] OTHER -> UNCHANGED vars

Demand == granted /\ Issue /\ UNCHANGED <<receipts, granted>>
DirectFirst == First /\ UNCHANGED <<receipts, granted>>
DirectMarker == Marker /\ UNCHANGED <<receipts, granted>>
DirectSecond == Second /\ UNCHANGED <<receipts, granted>>
QueueNative == Subscribe /\ UNCHANGED <<receipts, granted>>
RunAssimilation == Assimilate /\ UNCHANGED <<receipts, granted>>
RunReaction == Reaction /\ UNCHANGED <<receipts, granted>>
EOFReceipt == receipts = Rows /\ End /\ UNCHANGED <<receipts, granted>>

BlobNext ==
  \/ (\E r \in Rows : Receive(r))
  \/ Demand \/ DirectFirst \/ DirectMarker \/ DirectSecond
  \/ QueueNative \/ RunAssimilation \/ RunReaction \/ EOFReceipt

BlobSpec == BlobInit /\ [][BlobNext]_cb
BlobFair == BlobSpec
  /\ WF_cb(\E r \in Rows : Receive(r)) /\ WF_cb(EOFReceipt)
  /\ WF_cb(Demand) /\ WF_cb(DirectFirst) /\ WF_cb(DirectMarker) /\ WF_cb(DirectSecond)
  /\ WF_cb(QueueNative) /\ WF_cb(RunAssimilation) /\ WF_cb(RunReaction)

\* @ref LLP 0159#b38
BlobGate ==
  /\ granted = ("direct" \in receipts)
  /\ issued > 0 => granted
  /\ eof => receipts = Rows

\* @ref LLP 0159#b38
BlobDelivery ==
  /\ Delivery
  /\ IF issued < Focus THEN phase = "absent"
     ELSE IF "Y2" \notin receipts THEN phase = "pending" /\ calls = <<>>
     ELSE phase = (IF regs = <<>> THEN "recipe" ELSE "ready")

\* @ref LLP 0159#b38
BlobOrder == Order

\* @ref LLP 0159#b38
BlobCompleted == <>(eof /\ issued = Want /\ native = "done" /\ Ids = {0, 1, 2, 3, 5, 6})

Witness == "off"

\* @ref LLP 0159#b38
BlobWitness ==
  CASE Witness = "blocked-root" -> ~("C" \in receipts /\ "result" \in receipts /\ ~granted)
    [] Witness = "pending" -> ~(granted /\ "Y1" \in receipts /\ "Y2" \notin receipts /\ waiting = <<1, 6, 2, 4>>)
    [] Witness = "before-result" -> ~(granted /\ "result" \notin receipts /\ native = "done")
    [] Witness = "recipe" -> ~(phase = "recipe" /\ "C" \notin receipts)
    [] Witness = "late" -> ~(jobEOF /\ Len(calls) > 0 /\ Head(calls) = Event(5))
    [] Witness = "split" -> NoNativeBetween
    [] OTHER -> TRUE
=============================================================================
