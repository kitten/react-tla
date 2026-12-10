---- MODULE ImportFlushLatch ----
EXTENDS FlightScalarRunWake, TLAPS

\* Entering the import loop resets capacity, and reporting backpressure
\* leaves that loop. This is a one-run invariant, not synchronization.
ImportCapacity == ph = "imp" => ncap = TRUE

THEOREM ImportCapacityInit == Init => ImportCapacity
BY DEF Init, ImportCapacity

THEOREM ImportCapacityStep ==
  ASSUME ImportCapacity, [Next]_vars
  PROVE  ImportCapacity'
<1>1. CASE Sched BY <1>1 DEF Sched, FlushStart, ImportCapacity
<1>2. CASE FlushImp BY <1>2 DEF FlushImp, ImportCapacity
<1>3. CASE FlushReg BY <1>3 DEF FlushReg, ImportCapacity
<1>4. CASE EndWalk BY <1>4 DEF EndWalk, ImportCapacity
<1>5. CASE BeginWalk \/ CallerStep \/ Client \/ BeginRead \/ Finished \/ UNCHANGED vars
  <2>1. UNCHANGED <<ph, ncap>>
    BY <1>5 DEF BeginWalk, CallerStep, Client, BeginRow, ClientStep, EndClient,
                BeginRead, Finished, vars, schedV
  <2>. QED BY <2>1 DEF ImportCapacity
<1>. QED BY <1>1, <1>2, <1>3, <1>4, <1>5 DEF Next, Producer

THEOREM LiveImportCapacity == Spec => []ImportCapacity
BY ImportCapacityInit, ImportCapacityStep, PTL DEF Spec

====
