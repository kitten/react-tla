---- MODULE LaneObservation ----
EXTENDS Sequences
Steps == <<[op |-> "request-sync", lane |-> "", root |-> "",
            stillPending |-> {"sync"}, extra |-> {}]>>
Goal == Len(Steps)
====
