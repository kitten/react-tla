---- MODULE WireAlignMC ----
EXTENDS FlightScalarRunWake

\* TLC copy of WireAlign!Al on the live H run (WireAlign loads TLAPS
\* modules that TLC does not have), omitting the after-tag conjunct.
WI == INSTANCE WireProjDef WITH Kp <- LAMBDA e : e.tag = "imp",
                                Mt <- LAMBDA e, r : e.json[1][2][2] = r.key
WG == INSTANCE WireProjDef WITH Kp <- LAMBDA e : e.tag = "reg",
                                Mt <- LAMBDA e, r : TRUE

Sq(q) == q \in Seq({q[j] : j \in DOMAIN q})
SelI == IF dpc = "start" /\ dlab = "imp" THEN Tail(iq) ELSE iq
SelR == IF dpc = "start" /\ dlab = "reg" THEN Tail(rq) ELSE rq

Al ==
  /\ Sq(wire) /\ Sq(iq) /\ Sq(rq)
  /\ dpc = "start" /\ dlab = "imp" => iq # <<>>
  /\ dpc = "start" /\ dlab = "reg" => rq # <<>>
  /\ WI!WR(wire, SelI) /\ WG!WR(wire, SelR)

\* Reachability probes, each expected to be violated.
NoImpTaken == ~(dpc = "start" /\ dlab = "imp" /\ Len(SelI) >= 1)
NoTwoImps == Len(iq) < 2
====
