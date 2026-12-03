---- MODULE CycleObservation ----
\* Small standalone witness. The gate supplies this module from each replay.
Step(op) == [op |-> op, class |-> "sync", size |-> 1, values |-> <<>>,
             phase |-> "open", flag |-> FALSE, log |-> <<>>]
Steps == <<Step("place"), Step("prepare"), Step("walk"), Step("finish"),
           Step("claim"), Step("mutate"), Step("layout"), Step("observe")>>
====
