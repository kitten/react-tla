---- MODULE FlightCaptureRootPressure ----
EXTENDS FlightCaptureFamily, TLC

\* Padding adds aliases to the root row but no F targets.
PressureInit ==
  \E profile \in {1, 2}, a,b \in BOOLEAN:
    \E slot \in (IF profile = 1 THEN 1..8 ELSE 1..10):
      s = Initial(profile, a, b, slot) @@ ("stage" :> "pending")

Offer(regular, rest) ==
  s' = [s EXCEPT !.wire = @ \o s.ledger \o regular,
      !.flushEnds = Append(@, Len(s.wire) + Len(s.ledger) + Len(regular)),
      !.debt = @ - Len(regular), !.ledger = <<>>, !.models = rest,
      !.stage = IF s.stage = "pending" THEN "detached" ELSE s.stage]

PressureFlush ==
  /\ s.piped /\ s.stage = "pending" /\ s.models # <<>>
  /\ Offer(<<RC,R0>>, SubSeq(s.models, 3, Len(s.models)))

Drain ==
  /\ s.stage = "detached"
  /\ s' = [s EXCEPT !.stage = "attached"]

ResumeFlush ==
  /\ s.stage = "attached" /\ s.models # <<>>
  /\ Offer(s.models, <<>>)

PressureClose == s.stage = "attached" /\ Close

PressureProgress ==
  (\E j \in Ps: Settle(j) \/ Ping(j)) \/ RootBatch \/ RetryBatch
  \/ Pipe \/ PressureFlush \/ Drain \/ ResumeFlush \/ PressureClose
  \/ End \/ DemandRoot \/ ReadRoot \/ Demand \/ Serve
  \/ (\E row \in 1..19: Dispatch(row))

PressureNext == PressureProgress \/ (Done /\ UNCHANGED s)
PressureFair == PressureInit /\ [][PressureNext]_s /\ WF_s(PressureProgress)

ProducedLedger == IF s.nextId = 1 THEN <<>> ELSE
  RootLedger \o (IF Len(s.tried) >= 1 THEN RetryLedger(s.tried[1]) ELSE <<>>)
             \o (IF Len(s.tried) = 2 THEN RetryLedger(s.tried[2]) ELSE <<>>)
ProducedModels == IF s.nextId = 1 THEN <<>> ELSE
  <<RC,R0>> \o [i \in DOMAIN s.tried |-> RP(s.tried[i])]

\* @ref LLP 0193#b1 @invariant INV-CAPROOTPRESSURE-TRANSPORT
Transport ==
  /\ s.created = (IF s.nextId = 1 THEN {<<0,-1,0>>} ELSE Created)
  /\ SelectSeq(s.wire, LAMBDA r: r \notin Models) \o s.ledger = ProducedLedger
  /\ SelectSeq(s.wire, LAMBDA r: r \in Models) \o s.models = ProducedModels
  /\ s.debt = (IF s.nextId = 1 THEN 1 ELSE 4) - CountModels(s.wire)
  /\ (s.stage = "pending") = (s.wire = <<>>)
  /\ (s.stage = "detached") => CountModels(s.wire) = 2
  /\ \A f \in DOMAIN s.flushEnds:
       LET start == IF f = 1 THEN 1 ELSE s.flushEnds[f-1] + 1
           batch == SubSeq(s.wire, start, s.flushEnds[f])
           paid == CountModels(batch)
       IN /\ paid > 0
          /\ \A i \in DOMAIN batch: (batch[i] \in Models) <=> (i > Len(batch) - paid)
  /\ \A a,b \in DOMAIN s.wire:
       (s.wire[b] = R0 /\ s.wire[a] \in ToSet(RootLedger)) \/
       (\E j \in Ps: s.wire[b] = RP(j) /\ s.wire[a] \in ToSet(RetryLedger(j)))
       => a < b
  /\ s.closed => s.stage = "attached" /\ s.debt = 0 /\ Ends
                 /\ s.ledger = <<>> /\ s.models = <<>>
  /\ s.received <= Len(s.wire)
  /\ s.eof => s.closed /\ s.received = Len(s.wire)

\* @ref LLP 0193#b1 @invariant INV-CAPROOTPRESSURE-CLIENT
Client == Graph /\ Roles /\ ReadyFor(PressureNext)

\* @ref LLP 0193#b1
PressureService == <>Done

NoRetainedResults ==
  ~(s.stage = "detached" /\ Len(s.models) = 2 /\ s.ledger = <<>> /\
    s.write = <<TRUE,TRUE>>)
NoDetachedRetry ==
  ~(s.stage = "detached" /\ s.ledger # <<>> /\ s.models # <<>>)
====
