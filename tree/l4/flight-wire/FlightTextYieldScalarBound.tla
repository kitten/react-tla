----------------------- MODULE FlightTextYieldScalarBound -----------------------
EXTENDS FlightSurplusReturnOwed

\* @ref LLP 0145#b9
TextYieldReturnSeam ==
  /\ CRow(3).id = 1 /\ CRow(3).k = "V"
  /\ CRow(4).id = 1 /\ CRow(4).k = "V"
  /\ CRow(Done).id = 1 /\ CRow(Done).k = "C" /\ CRow(Done).refs = {2}
  /\ CRow(Writer).id = 2 /\ CRow(Writer).k = "W" /\ CRow(Writer).refs = {}
  /\ \A i \in 1 .. Len(qbuf) :
        qbuf[i].st = "init" =>
          qbuf[i].rd = IF i = 3 THEN {2} \cup {} ELSE {}

\* @ref LLP 0145#b9
BoundedCompletion == CompletedProgram

\* @ref LLP 0145#b9
BoundedOwnership == ReturnOwnership

\* @ref LLP 0145#b9
ExcludeMixedRoute == ExcludeMixedCompletion

\* @ref LLP 0145#b9
ExcludeReservedRoute == OwedWitness

=============================================================================
