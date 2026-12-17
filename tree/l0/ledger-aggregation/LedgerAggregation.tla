---- MODULE LedgerAggregation ----
EXTENDS Integers, Sequences

CONSTANT Batches
VARIABLES pin, dev, phase, available, fresh, frozen, rejected, unreadable,
          inputs, done, writes, cells, resolved, shared, totals
vars == <<pin, dev, phase, available, fresh, frozen, rejected, unreadable,
          inputs, done, writes, cells, resolved, shared, totals>>

\* 10 denotes undefined for either extremum. Mask positions 0, 1 and
\* 31 are retained as a set. Set entries use four primitive names.
Empty == [bit |-> FALSE, bits |-> {}, high |-> 10, low |-> 10, tags |-> {}]
Entry(batch, j) ==
  CASE batch = "pos" -> [n |-> <<2,7,4>>[j], bits |-> <<{0},{31},{0}>>[j],
                          tag |-> <<"a","nan","a">>[j]]
    [] batch = "neg" -> [n |-> <<-2,-5,-3>>[j], bits |-> <<{1},{0},{1}>>[j],
                          tag |-> <<"b","nan","b">>[j]]
    [] OTHER -> [n |-> 0, bits |-> {}, tag |-> "zero"]

Add(c, e) ==
  [bit |-> TRUE,
   bits |-> c.bits \cup e.bits,
   high |-> IF c.high = 10 \/ e.n > c.high THEN e.n ELSE c.high,
   low |-> IF c.low = 10 \/ e.n < c.low THEN e.n ELSE c.low,
   tags |-> c.tags \cup {e.tag}]

Fold(c, batch) ==
  IF batch = "empty" THEN c
  ELSE Add(Add(Add(c, Entry(batch,1)), Entry(batch,2)), Entry(batch,3))

View(c) ==
  [bit |-> c.bit, mask |-> <<0 \in c.bits, 1 \in c.bits, 31 \in c.bits>>,
   high |-> c.high, low |-> c.low,
   members |-> <<"a" \in c.tags, "b" \in c.tags, "nan" \in c.tags, "zero" \in c.tags>>]

Init ==
  /\ pin \in BOOLEAN /\ dev \in BOOLEAN /\ phase = "start"
  /\ available = <<>> /\ fresh = FALSE /\ frozen = FALSE
  /\ rejected = <<>> /\ unreadable = 0 /\ shared = FALSE
  /\ inputs = <<>> /\ done = <<>> /\ writes = <<>> /\ cells = <<Empty, Empty>>
  /\ resolved = 0 /\ totals = <<>>

Probe ==
  /\ phase = "start" /\ phase' = "exports"
  /\ available' = [i \in 1..7 |-> pin]
  /\ UNCHANGED <<pin, dev, fresh, frozen, rejected, unreadable, inputs,
                 done, writes, cells, resolved, shared, totals>>

Reject(kind,v) ==
  IF kind = "min" \/ kind = "max" THEN v = "nan"
  ELSE kind = "set" /\ v \in {"object","function","localSymbol"}

Capture ==
  /\ phase = "exports" /\ pin /\ phase' = "captured"
  /\ inputs' \in [1..2 -> Batches]
  /\ fresh' = TRUE /\ frozen' = dev
  /\ rejected' = <<Reject("max","nan"), Reject("min","nan"), Reject("set","object"),
                   Reject("set","function"), Reject("set","localSymbol")>>
  /\ unreadable' = 10
  /\ UNCHANGED <<pin, dev, available, done, writes, cells, resolved, shared, totals>>

Render ==
  /\ phase = "captured" /\ phase' = "stream"
  /\ shared' = TRUE /\ resolved' = 0
  /\ UNCHANGED <<pin, dev, available, fresh, frozen, rejected, unreadable,
                 inputs, done, writes, cells, totals>>

\* The first wrapper owns the pair. The second reaches only task 1
\* through a reference to the already serialized Promise.
Completed == {done[i] : i \in DOMAIN done}
Task(t) ==
  /\ phase = "stream" /\ t \notin Completed
  /\ done' = Append(done,t)
  /\ writes' = Append(writes, IF inputs[t] = "empty" THEN 0 ELSE 15)
  /\ cells' = [i \in 1..2 |-> IF i = 1 \/ t = 1 THEN Fold(cells[i], inputs[t]) ELSE cells[i]]
  /\ UNCHANGED <<pin, dev, phase, available, fresh, frozen, rejected,
                 unreadable, inputs, resolved, shared, totals>>

Close ==
  /\ phase = "stream" /\ Len(done) = 2 /\ phase' = "closed"
  /\ resolved' = unreadable
  /\ totals' = <<View(cells[1]), View(cells[2])>>
  /\ UNCHANGED <<pin, dev, available, fresh, frozen, rejected, unreadable,
                 inputs, done, writes, cells, shared>>

Next == Probe \/ Capture \/ Render \/ Task(1) \/ Task(2) \/ Close
Spec == Init /\ [][Next]_vars

\* Expected results depend on the authored batches, independently of
\* settlement order, intermediate cells and the implementation of Add.
Included(i) == IF i = 1 THEN {inputs[1],inputs[2]} ELSE {inputs[1]}
Active(i) == Included(i) \ {"empty"}
Pos(i) == "pos" \in Included(i)
Neg(i) == "neg" \in Included(i)
Zero(i) == "zero" \in Included(i)

\* @ref LLP 0403#b1
LedgerWrites ==
  /\ (phase # "start" => available = <<pin,pin,pin,pin,pin,pin,pin>>)
  /\ (Len(inputs) = 2 => rejected = <<TRUE,TRUE,TRUE,TRUE,TRUE>>)
  /\ \A j \in DOMAIN done : writes[j] = (IF inputs[done[j]] # "empty" THEN 3 * 5 ELSE 0)
  /\ cells[1].bit = (\E t \in Completed : inputs[t] # "empty")

\* @ref LLP 0403#b2
CaptureLifetime ==
  /\ (Len(inputs) = 2 => unreadable = 10)
  /\ (phase \in {"stream","closed"} => shared)
  /\ cells[2].bit = (\E t \in Completed : t = 1 /\ inputs[t] # "empty")
  /\ (1 \notin Completed => cells[2] = Empty)
  /\ (IF phase = "closed" THEN resolved = 10 /\ Len(totals) = 2 /\ Len(done) = 2
      ELSE resolved = 0 /\ totals = <<>>)

\* @ref LLP 0403#b3
BitTotal ==
  /\ (Len(inputs) = 2 => fresh /\ frozen = dev)
  /\ \A i \in DOMAIN totals : totals[i].bit = (Active(i) # {})

\* @ref LLP 0403#b4
MaskTotal ==
  \A i \in DOMAIN totals : totals[i].mask = <<Pos(i) \/ Neg(i), Neg(i), Pos(i)>>

\* @ref LLP 0403#b5
MaximumTotal ==
  \A i \in DOMAIN totals : totals[i].high =
    (IF Pos(i) THEN 7 ELSE IF Zero(i) THEN 0 ELSE IF Neg(i) THEN -2 ELSE 10)

\* @ref LLP 0403#b6
MinimumTotal ==
  \A i \in DOMAIN totals : totals[i].low =
    (IF Neg(i) THEN -5 ELSE IF Zero(i) THEN 0 ELSE IF Pos(i) THEN 2 ELSE 10)

\* @ref LLP 0403#b7
SetTotal ==
  \A i \in DOMAIN totals :
    totals[i].members = <<Pos(i), Neg(i), Pos(i) \/ Neg(i), Zero(i)>>
====
