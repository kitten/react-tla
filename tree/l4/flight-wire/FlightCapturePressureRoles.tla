---- MODULE FlightCapturePressureRoles ----
EXTENDS FlightCaptureFamily, TLC

CONSTANT Fault

BoundInit ==
  \E profile \in {1,2}, a,b \in BOOLEAN:
    \E slot \in (IF profile = 1 THEN 1..8 ELSE 1..10):
      \E earlyF \in (IF profile = 1 THEN BOOLEAN ELSE {TRUE}):
        s = Initial(profile,a,b,slot) @@ [stopped |-> FALSE, earlyF |-> earlyF]

\* In the concatenation, group one's direct reuse dirties unit 0.
\* All later groups see the shared F0 before their own reuse Q/F pairs.
FirstLedger == IF s.earlyF THEN
  SubSeq(RootLedger,1,5) \o <<F0>> \o
  SelectSeq(SubSeq(RootLedger,6,Len(RootLedger)), LAMBDA r: r # F0)
  ELSE RootLedger

BuildRoot ==
  /\ s.nextId = 1
  /\ s' = [s EXCEPT !.nextId = 10, !.created = Created, !.debt = 4,
                 !.ledger = FirstLedger, !.models = <<RC,R0>>]

ProducedLedger == IF s.nextId = 1 THEN <<>> ELSE
  FirstLedger \o (IF Len(s.tried) >= 1 THEN RetryLedger(s.tried[1]) ELSE <<>>)
             \o (IF Len(s.tried) = 2 THEN RetryLedger(s.tried[2]) ELSE <<>>)
ProducedModels == IF s.nextId = 1 THEN <<>> ELSE
  <<RC,R0>> \o [i \in DOMAIN s.tried |-> RP(s.tried[i])]

\* A positive projected flush offers either all rows or a nonempty prefix
\* and stops. The boundary can be at any row in either lane, repeatedly.
\* A flush with no local rows and an attached no-op drain erase to stutter.
Offer ==
  /\ s.piped /\ ~s.stopped /\ ~s.closed
  /\ \E n \in 1..(Len(s.ledger)+Len(s.models)), stop \in BOOLEAN:
       LET l == IF n <= Len(s.ledger) THEN n ELSE Len(s.ledger)
           m == n-l
           bypass == Fault = "ledger-bypass" /\ stop /\ l < Len(s.ledger)
                     /\ s.models # <<>>
           paid == IF bypass THEN m+1 ELSE m
       IN /\ ~stop => n = Len(s.ledger)+Len(s.models)
          /\ s' = [s EXCEPT
                !.wire = @ \o SubSeq(s.ledger,1,l) \o SubSeq(s.models,1,paid),
                !.ledger = SubSeq(@,l+1,Len(@)),
                !.models = SubSeq(@,paid+1,Len(@)),
                !.debt = @ - paid - (IF Fault = "ledger-debt" THEN l ELSE 0),
                !.stopped = stop]

Drain ==
  /\ s.stopped /\ Fault # "no-drain"
  /\ s' = [s EXCEPT !.stopped = FALSE]

BoundClose == ~s.stopped /\ Close

BoundProgress ==
  (\E j \in Ps: Settle(j) \/ Ping(j)) \/ BuildRoot \/ RetryBatch
  \/ Pipe \/ Offer \/ Drain \/ BoundClose \/ End \/ DemandRoot
  \/ ReadRoot \/ Demand \/ Serve \/ (\E row \in 1..19: Dispatch(row))
BoundNext == BoundProgress \/ (Done /\ UNCHANGED s)
BoundFair == BoundInit /\ [][BoundNext]_s /\ WF_s(BoundProgress)

\* @ref LLP 0241#b1 @invariant INV-CAPPRESSUREROLES-TRANSPORT
BoundTransport ==
  /\ s.created = (IF s.nextId = 1 THEN {<<0,-1,0>>} ELSE Created)
  /\ SelectSeq(s.wire,LAMBDA r: r \notin Models) \o s.ledger = ProducedLedger
  /\ SelectSeq(s.wire,LAMBDA r: r \in Models) \o s.models = ProducedModels
  /\ Len(s.wire) = Cardinality(ToSet(s.wire))
  /\ s.debt = (IF s.nextId = 1 THEN 1 ELSE 4) - CountModels(s.wire)
  /\ \A i \in DOMAIN s.wire:
       LET r == s.wire[i]
           earlier == ToSet(SubSeq(s.wire,1,i-1))
       IN /\ r \in Models => ToSet(FirstLedger) \subseteq earlier
          /\ \A j \in DOMAIN s.tried:
               r = RP(s.tried[j]) =>
                 \A k \in 1..j: ToSet(RetryLedger(s.tried[k])) \subseteq earlier
  /\ s.closed => ~s.stopped /\ s.debt = 0 /\ Ends
                 /\ s.ledger = <<>> /\ s.models = <<>>
  /\ s.received <= Len(s.wire)
  /\ s.eof => s.closed /\ s.received = Len(s.wire)

\* @ref LLP 0241#b1 @invariant INV-CAPPRESSUREROLES-CLIENT
BoundClient == Graph /\ Roles /\ ReadyFor(BoundNext)

\* @ref LLP 0241#b1
BoundNoPostClose == [][s.closed => UNCHANGED s.wire]_s

\* @ref LLP 0241#b1
BoundService == <>Done
====
