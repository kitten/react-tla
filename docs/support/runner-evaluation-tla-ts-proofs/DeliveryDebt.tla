---- MODULE DeliveryDebt ----
EXTENDS WireAlign

\* Transport accounting, separate from producer pendingChunks and from
\* root readiness. BeginRow takes a row off the wire, but the client
\* still owns it through ret, until EndClient releases the call slot.
ActiveCount == IF RowActive THEN 1 ELSE 0
DeliveryCount == Len(wire) + ActiveCount

THEOREM RowReadTransfers ==
  ASSUME Sq(wire), BeginRow, Head(wire).tag \in {"imp", "reg"}
  PROVE /\ Len(wire') = Len(wire) - 1 /\ ~RowActive /\ RowActive'
        /\ DeliveryCount' = DeliveryCount
<1>1. /\ dpc = "idle" /\ wire # <<>> /\ wire' = Tail(wire)
      /\ dpc' = "start" /\ dlab' = Head(wire).tag
  BY DEF BeginRow
<1>2. Len(wire) \in Nat /\ Len(wire') = Len(wire) - 1 BY <1>1, SqIs, WI!SeqFacts
<1>3. ~RowActive /\ RowActive' BY <1>1 DEF RowActive
<1>4. ActiveCount = 0 /\ ActiveCount' = 1 BY <1>3 DEF ActiveCount
<1>5. DeliveryCount' = DeliveryCount BY <1>2, <1>4 DEF DeliveryCount
<1>. QED BY <1>2, <1>3, <1>5

THEOREM RootReadAddsNoDelivery ==
  ASSUME BeginRead
  PROVE ~RowActive /\ ~RowActive' /\ DeliveryCount' = DeliveryCount
BY DEF BeginRead, DeliveryCount, ActiveCount, RowActive

\* Consuming the decoded queue head or taking a parser/wake step does
\* not release the row slot. CaseP and after typing are from WireAlign.
THEOREM ClientKeepsDelivery ==
  ASSUME ClientStep, CaseP, after \in AfterS
  PROVE RowActive' = RowActive /\ DeliveryCount' = DeliveryCount
<1>1. RowActive' = RowActive BY ClientKeepsSlot
<1>2. wire' = wire BY DEF ClientStep, joinV
<1>. QED BY <1>1, <1>2 DEF DeliveryCount, ActiveCount

THEOREM EndClientRetires ==
  ASSUME EndClient, Sq(wire)
  PROVE ~RowActive' /\ DeliveryCount = DeliveryCount' + ActiveCount
<1>1. ~RowActive' /\ wire' = wire BY DEF EndClient, joinV, RowActive
<1>2. ActiveCount' = 0 BY <1>1 DEF ActiveCount
<1>3. Len(wire) \in Nat BY SqIs, WI!SeqFacts
<1>. QED BY <1>1, <1>2, <1>3 DEF DeliveryCount

\* Includes the live close (Sched /\ S!FlushEnd).
THEOREM SchedKeepsDelivery ==
  ASSUME Sched
  PROVE UNCHANGED <<wire, RowActive, DeliveryCount>>
BY DEF Sched, clientV, joinV, RowActive, DeliveryCount, ActiveCount

====
