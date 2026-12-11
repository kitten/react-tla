------------------------ MODULE FlightReturnCallbacks ------------------------
EXTENDS FlightIteratorCallbacks

ASSUME ReturnWord

Witness == "off"

\* @ref LLP 0126#b14
ReturnDelivery == Delivery

\* @ref LLP 0126#b14
ReturnOrder == Order

\* @ref LLP 0126#b14
TerminalBoundary ==
  IF issued < Focus THEN phase = "absent"
  ELSE IF front < CloseAt THEN phase = "pending" /\ calls = <<>>
  ELSE IF regs = <<>> THEN phase = "recipe"
  ELSE phase = "ready"

\* @ref LLP 0126#b14
CompletedCallbacks == <>(eof /\ issued = Want /\ native = "done" /\ {0, 1, 2, 3, 5, 6} = Ids)

\* @ref LLP 0126#b14
NoWriterPendingList == Witness # "writer" \/ ~(front = CloseAt - 1 /\ phase = "pending" /\ regs = <<1, 6, 2>>)

\* @ref LLP 0126#b14
NoDeferredRecipe == Witness # "deferred" \/ ~(front = CloseAt /\ ~eof /\ phase = "recipe" /\ issued = Want)
=============================================================================
