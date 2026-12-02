---- MODULE SchedulerGeneratedCases ----
EXTENDS SchedulerGenerated

Tie == <<"schedule", "schedule", "yield">>
Expiry == <<"schedule", "advance", "yield-now">>
CaseInit == QueueInit /\ word \in {Tie, Expiry}

(* @ref LLP 0012#b1 @source DERIVED *)
TieOrder == word # Tie \/ ~Done \/ logs = <<<<>>, <<>>, <<"t2">>, <<"t1">>>>

(* @ref LLP 0012#b3 @source DERIVED *)
ExpiryOverridesYield == word # Expiry \/ ~Done \/ logs = <<<<>>, <<>>, <<"t2">>, <<>>>>
====
