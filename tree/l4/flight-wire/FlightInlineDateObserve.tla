------------------------ MODULE FlightInlineDateObserve ------------------------
EXTENDS FlightInlineDateCompose

\* Per-cell safety, without a global-close or other-cell premise.
\* @ref LLP 0166#b7
CellObservation ==
  /\ EnabledAgree
  /\ \A m \in Items :
       /\ (st.cs[m] = "done" => st.np[m] = 1 /\ st.val[m] = Expected(kind)[m])
       /\ (b.cs[m] = "done" => b.np[m] = 1 /\ b.val[m] = Expected(EraseKind(kind))[m])
=============================================================================
