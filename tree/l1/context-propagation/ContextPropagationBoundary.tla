---- MODULE ContextPropagationBoundary ----
EXTENDS Integers, Sequences, FiniteSets
VARIABLES payloads, work

NoWork == [cut |-> 0, lanes |-> {}]
Init == payloads = <<>> /\ work = NoWork
Offer(provider, version) ==
  /\ payloads' = Append(payloads, [provider |-> provider, version |-> version])
  /\ UNCHANGED work

Capture(cut, lanes) ==
  /\ work = NoWork
  /\ work' = [cut |-> cut, lanes |-> lanes]
  /\ UNCHANGED payloads

Release == work # NoWork /\ work' = NoWork /\ UNCHANGED payloads

Eligible(submitted) ==
  {i \in 1..(work.cut - 1) : submitted[i].lane \in work.lanes}

Version(ids, provider, initial) ==
  LET matches == {i \in ids : payloads[i].provider = provider}
  IN IF matches = {} THEN initial
     ELSE payloads[CHOOSE i \in matches : \A j \in matches : j <= i].version
====
