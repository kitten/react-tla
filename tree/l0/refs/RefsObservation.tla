---- MODULE RefsObservation ----
EXTENDS Sequences
Steps == <<[op |-> "mount", kind |-> "object", handle |-> "h1", attached |-> TRUE, held |-> "instance", cleanup |-> FALSE, registered |-> 0, ran |-> 0]>>
Goal == Len(Steps)
====
