---- MODULE FlightReplyValues ----
CONSTANT Fault
VARIABLE st

ActiveFault == Fault
Profiles == {"date", "map", "set", "form", "promise"}
Form == <<<<"tag", "first">>, <<"note", "middle">>, <<"tag", "last">>>>

Payload(p) ==
  CASE p = "date" -> "1712345678901"
    [] p = "map" -> <<<<"z", 7>>, <<"a", 0>>>>
    [] p = "set" -> <<"z", "a">>
    [] p = "form" -> Form
    [] p = "promise" -> <<"done", 7>>

Init ==
  \E p \in Profiles:
    st = [profile |-> p, phase |-> "authored", settled |-> FALSE, result |-> <<>>]

Encode ==
  /\ st.phase = "authored"
  /\ st' = [st EXCEPT !.phase = "encoded"]

Decode ==
  /\ st.phase = "encoded"
  /\ st' = [st EXCEPT !.phase = "decoded"]

Settle ==
  /\ st.phase = "decoded" /\ st.profile = "promise" /\ ~st.settled
  /\ ActiveFault # "omit settlement"
  /\ st' = [st EXCEPT !.settled = TRUE]

Observe ==
  /\ st.phase = "decoded"
  /\ (st.profile # "promise" \/ st.settled \/ ActiveFault = "allow early observation")
  /\ LET value == IF ActiveFault = "group form entries" /\ st.profile = "form"
                  THEN <<Form[1], Form[3], Form[2]>>
                  ELSE Payload(st.profile)
     IN st' = [st EXCEPT !.phase = "observed", !.result = <<"reply", value>>]

Next == Encode \/ Decode \/ Settle \/ Observe
Spec == Init /\ [][Next]_st
        /\ WF_st(Encode) /\ WF_st(Decode) /\ WF_st(Settle) /\ WF_st(Observe)

\* @ref LLP 0298#b2 @invariant INV-REPLYVALUEPROJECTION
CompletedProjection ==
  st.phase = "observed" => st.result = <<"reply", Payload(st.profile)>>

\* @ref LLP 0298#b3 @invariant INV-REPLYVALUESETTLED
SettledAtObservation ==
  (st.phase = "observed" /\ st.profile = "promise") => st.settled

\* @ref LLP 0298#b4
EventuallyObserved == <>(st.phase = "observed")
====
