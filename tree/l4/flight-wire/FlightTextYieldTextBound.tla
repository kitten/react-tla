----------------------- MODULE FlightTextYieldTextBound -----------------------
EXTENDS FlightSurplusTextOwed

\* @ref LLP 0148#b12
TextYieldReturnSeam ==
  /\ CRow(3).id = 1 /\ CRow(3).k = "V"
  /\ CRow(4).id = 1 /\ CRow(4).k = "V"
  /\ CRow(Done).id = 1 /\ CRow(Done).k = "C" /\ CRow(Done).refs = {2}
  /\ CRow(Writer).id = 2 /\ CRow(Writer).k = "W" /\ CRow(Writer).refs = {3}
  /\ CRow(5).id = 3 /\ CRow(5).k = "T"
  /\ \A i \in 1 .. Len(qbuf) :
        qbuf[i].st = "init" =>
          qbuf[i].rd = IF i = 3 THEN {2} \cup {3} ELSE {}

\* @ref LLP 0148#b12
BoundedCompletion == CompletedProgram

\* @ref LLP 0148#b12
BoundedOwnership == ReturnOwnership

\* @ref LLP 0148#b12
ExcludeMixedRoute == ExcludeMixedCompletion

\* @ref LLP 0148#b12
ExcludeReservedRoute == OwedWitness

=============================================================================
