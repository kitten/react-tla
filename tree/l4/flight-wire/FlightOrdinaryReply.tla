---- MODULE FlightOrdinaryReply ----
CONSTANT Fault
VARIABLE st

ActiveFault == Fault
Readers == {"first", "second"}

Args(label, count) ==
  <<label, [count |-> count, items |-> <<TRUE, [name |-> "sample", note |-> "null"]>>]>>

Init ==
  \E label \in {"ready", "$reply"}, count \in {0, 7}:
    st = [authored |-> Args(label, count), encoded |-> FALSE,
          completed |-> {}, results |-> [r \in Readers |-> <<>>]]

Encode ==
  /\ ~st.encoded
  /\ st' = [st EXCEPT !.encoded = TRUE]

Complete(reader) ==
  /\ st.encoded /\ reader \notin st.completed
  /\ (ActiveFault # "omit second completion" \/ reader # "second")
  /\ LET result == IF ActiveFault = "wrong completed count" /\ reader = "second"
                   THEN Args(st.authored[1], IF st.authored[2].count = 0 THEN 7 ELSE 0)
                   ELSE st.authored
     IN st' = [st EXCEPT !.completed = @ \cup {reader}, !.results[reader] = result]

CompleteFirst == Complete("first")
CompleteSecond == Complete("second")
Next == Encode \/ CompleteFirst \/ CompleteSecond
Spec == Init /\ [][Next]_st
        /\ WF_st(Encode) /\ WF_st(CompleteFirst) /\ WF_st(CompleteSecond)

\* @ref LLP 0294#b2
CompletedProjection ==
  \A reader \in st.completed:
    st.encoded /\ st.results[reader] = st.authored

\* @ref LLP 0294#b3
BothComplete == <>(st.completed = Readers)
====
