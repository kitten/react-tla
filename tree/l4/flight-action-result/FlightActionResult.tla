---- MODULE FlightActionResult ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLE st

ActiveFault == Fault

Builds == {"pin-dev", "pin-prod", "release-dev", "release-prod"}
Authors == {"pear", "ready"}
Schedules == {"whole", "one-byte"}

Projection(author) ==
  <<<<"receipt", IF author = "pear" THEN "pear 🍐" ELSE "ready">>,
    <<"total", IF author = "pear" THEN 5 ELSE 8>>,
    <<"accepted", TRUE>>>>

CaptureLength(build, author) ==
  IF build \in {"pin-prod", "release-prod"}
  THEN IF author = "pear" THEN 52 ELSE 48
  ELSE IF author = "pear" THEN 73 ELSE IF build = "pin-dev" THEN 67 ELSE 69

Init ==
  \E build \in Builds, author \in Authors, schedule \in Schedules:
    st = [author |-> author, schedule |-> schedule,
          size |-> CaptureLength(build, author), received |-> <<>>,
          eof |-> FALSE, observed |-> <<>>]

Capture == [i \in 1..st.size |-> i]

Receive ==
  /\ ~st.eof
  /\ Len(st.received) < st.size
  /\ LET offset == Len(st.received) + 1
         chunk == IF st.schedule = "whole" \/ ActiveFault = "batch one-byte schedule" THEN Capture
                  ELSE <<IF ActiveFault = "swap first offsets" /\ offset <= 2
                           THEN 3 - offset ELSE offset>>
     IN st' = [st EXCEPT !.received = @ \o chunk]

Close ==
  /\ ~st.eof
  /\ Len(st.received) = st.size \/ ActiveFault = "close before full receipt"
  /\ st' = [st EXCEPT !.eof = TRUE]

Observe ==
  /\ st.observed = <<>>
  /\ st.eof \/ ActiveFault = "observe before EOF"
  /\ ActiveFault # "omit observation"
  /\ LET fields == Projection(st.author)
     IN st' = [st EXCEPT !.observed =
          CASE ActiveFault = "reorder fields" -> <<fields[2], fields[1], fields[3]>>
            [] ActiveFault = "wrong total" -> [fields EXCEPT ![2][2] = 0]
            [] OTHER -> fields]

Next == Receive \/ Close \/ Observe
Spec == Init /\ [][Next]_st /\ WF_st(Receive) /\ WF_st(Close) /\ WF_st(Observe)

\* @ref LLP 0300#b2
Receipt ==
  /\ st.received = SubSeq(Capture, 1, Len(st.received))
  /\ Len(st.received) <= st.size
  /\ st.schedule = "whole" => st.received \in {<<>>, Capture}

\* @ref LLP 0300#b2
OneByteSteps ==
  [][st.schedule = "one-byte" =>
       Len(st.received') \in Len(st.received)..(Len(st.received) + 1)]_st

\* @ref LLP 0300#b3
CompletionAfterEOF ==
  /\ st.eof => st.received = Capture
  /\ st.observed # <<>> => st.eof

\* @ref LLP 0300#b3
CompletedProjection == st.observed # <<>> => st.observed = Projection(st.author)

\* @ref LLP 0300#b4
EventuallyObserved == <>(st.observed # <<>>)
====
