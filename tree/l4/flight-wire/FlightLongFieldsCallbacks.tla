----------------------- MODULE FlightLongFieldsCallbacks -----------------------
EXTENDS FlightReturnCallbacks

ASSUME LongFieldsWord

ExpectedFields ==
  <<<<"first", "dollar-text">>, <<"middle", "null">>>> \o
  (IF TwoFields THEN <<<<"last", IF Profile = "long-fields-equal"
                                  THEN "dollar-text" ELSE "unicode-text">>>>
   ELSE <<>>)

\* @ref LLP 0149#b13
LongFieldsDelivery ==
  /\ ReturnDelivery
  /\ \A i \in 1..Len(calls) : calls[i][2] = <<"done", ExpectedFields>>

\* @ref LLP 0149#b13
LongFieldsOrder == ReturnOrder

\* @ref LLP 0149#b13
LongFieldsBoundary == TerminalBoundary

\* @ref LLP 0149#b13
LongFieldsCompleted == CompletedCallbacks

\* @ref LLP 0149#b13
LongFieldsWriterWitness == NoWriterPendingList

\* @ref LLP 0149#b13
LongFieldsDeferredWitness == NoDeferredRecipe
===============================================================================
