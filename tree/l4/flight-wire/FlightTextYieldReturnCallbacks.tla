------------------- MODULE FlightTextYieldReturnCallbacks -------------------
EXTENDS FlightReturnCallbacks

ASSUME TextYieldWord

\* @ref LLP 0126#b15
TextYieldDelivery == ReturnDelivery

\* @ref LLP 0126#b15
TextYieldOrder == ReturnOrder

\* @ref LLP 0126#b15
TextYieldBoundary == TerminalBoundary

\* @ref LLP 0126#b15
TextYieldCompleted == CompletedCallbacks

\* @ref LLP 0126#b15
TextYieldWriterWitness == NoWriterPendingList

\* @ref LLP 0126#b15
TextYieldDeferredWitness == NoDeferredRecipe
=============================================================================
