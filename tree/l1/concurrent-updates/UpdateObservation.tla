---- MODULE UpdateObservation ----
Steps ==
  <<[op |-> "dispatch", lane |-> "d1"],
    [op |-> "transfer"],
    [op |-> "offer", lane |-> "d1"],
    [op |-> "yield-on"],
    [op |-> "prepare", lane |-> "d1", extra |-> <<>>],
    [op |-> "begin"],
    [op |-> "read", value |-> <<1>>],
    [op |-> "pause"],
    [op |-> "observe", value |-> <<>>],
    [op |-> "resume"],
    [op |-> "begin"],
    [op |-> "finish"],
    [op |-> "commit", value |-> <<1>>],
    [op |-> "observe", value |-> <<1>>]>>
====
