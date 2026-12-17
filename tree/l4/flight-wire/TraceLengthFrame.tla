---- MODULE TraceLengthFrame ----
EXTENDS FlightLengthFrame

CONSTANT Passes
VARIABLE idx

\* Each supplied loop pass is a separate check against Iter. The runner
\* verifies continuity of consecutive observations and saved slice state.
Start ==
  /\ idx \in DOMAIN Passes
  /\ wd = <<>> /\ cur = <<>> /\ i = 0 /\ pos = 0 /\ st = Reset /\ out = <<>>
Hold == UNCHANGED <<vars, idx>>

\* @ref LLP 0175#b6
PassAgreement ==
  LET p == Passes[idx] IN Iter(p.st, p.chunk, p.offset) = p.result

\* @ref LLP 0180#b9
OwnerAgreement ==
  LET p == Passes[idx]
      d == p.delivery
  IN IF d.role = "none" THEN TRUE
     ELSE /\ d.id = 1 /\ d.route = d.role
          /\ d.status = IF d.role = "item" THEN "fulfilled" ELSE "absent"
          /\ p.st.rs = "blen" /\ p.st.len = 0 /\ p.offset = p.result.i
          /\ p.result.out = <<[k |-> "row", id |-> d.id, tag |-> 65, parts |-> << <<>> >>]>>
====
