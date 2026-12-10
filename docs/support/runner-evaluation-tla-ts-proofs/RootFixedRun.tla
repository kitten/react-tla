---- MODULE RootFixedRun ----
EXTENDS RootWrittenOrdinal, IdpRootAccount

CONSTANTS AuthoredInput, AuthoredRow

FixedRunRow ==
  /\ IDP /\ RP
  /\ dpc = "P1344" => prow = AuthoredRow

THEOREM LiveFixedRun ==
  ASSUME CP, AuthoredRow = CanonicalRow(AuthoredInput,NF)
  PROVE Spec /\ [](in = AuthoredInput) => []FixedRunRow
<1>1. Spec => [](IdpStart /\ IdpRef /\ IdpCase) BY IdpSpec
<1>2. Spec => []IDP BY <1>1, IdpIsRA, PTL
<1>3. Spec => []RP BY RPSpec
<1>4. in = AuthoredInput /\ (dpc = "P1344" => prow = CanonicalRow(in,NF))
      => (dpc = "P1344" => prow = AuthoredRow)
  OBVIOUS
<1>. QED BY <1>2, <1>3, <1>4, LiveCanonicalParseRow, PTL DEF FixedRunRow
====
