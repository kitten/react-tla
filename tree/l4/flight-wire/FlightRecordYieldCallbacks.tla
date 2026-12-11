--------------------- MODULE FlightRecordYieldCallbacks ----------------------
EXTENDS FlightIteratorCallbacks

ASSUME RecordYieldWord /\ Focus = (IF Profile = "adjacent-records" THEN 2 ELSE 1)

Witness == "off"

\* @ref LLP 0151#b14
RecordDelivery == Delivery

\* @ref LLP 0151#b14
RecordOrder == Order

\* @ref LLP 0151#b14
RecordBoundary ==
  IF issued < Focus THEN phase = "absent"
  ELSE IF front <= (IF Profile = "adjacent-records" THEN 4 ELSE 1)
       THEN phase = "pending" /\ calls = <<>>
  ELSE phase = (IF regs = <<>> THEN "recipe" ELSE "ready")

\* @ref LLP 0151#b14
RecordCallbacksCompleted ==
  <>(eof /\ issued = Want /\ native = "done" /\ {0, 1, 2, 3, 5, 6} = Ids)

\* @ref LLP 0151#b14
RecordWitness ==
  CASE Witness = "pending" -> ~(front = RecordAt - 1 /\ waiting = <<1, 6, 2, 4>>)
    [] Witness = "deferred" -> ~(front = RecordAt /\ phase = "recipe")
    [] Witness = "late" -> ~(eof /\ jobEOF /\ issued = Want /\ Len(calls) > 0 /\ Head(calls) = Event(5))
    [] Witness = "split" -> NoNativeBetween
    [] OTHER -> TRUE
=============================================================================
