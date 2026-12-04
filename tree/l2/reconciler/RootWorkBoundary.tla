---- MODULE RootWorkBoundary ----
EXTENDS Integers, Sequences
VARIABLE work
None == [stage |-> "idle", cut |-> 0, class |-> "", readings |-> <<>>]
Init == work = None
Capture(cut, class) ==
  /\ work = None
  /\ work' = [stage |-> "running", cut |-> cut, class |-> class, readings |-> <<>>]
Read(context, store) ==
  /\ work.stage = "running"
  /\ work' = [work EXCEPT !.readings = Append(@, <<context, store>>)]
Pause ==
  /\ work.stage = "running"
  /\ work' = [work EXCEPT !.stage = "paused"]
Resume ==
  /\ work.stage = "paused"
  /\ work' = [work EXCEPT !.stage = "running"]
Seal ==
  /\ work.stage = "running"
  /\ work' = [work EXCEPT !.stage = "sealed"]
Release == work # None /\ work' = None

Eligible(submitted) ==
  {i \in DOMAIN submitted : i < work.cut /\ submitted[i].lane = work.class}

Frozen ==
  work # None /\ work' # None => <<work'.cut, work'.class>> = <<work.cut, work.class>>
====
