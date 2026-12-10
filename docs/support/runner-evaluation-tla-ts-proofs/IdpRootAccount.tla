---- MODULE IdpRootAccount ----
EXTENDS IdpClient, RootAccount

\* Root accounting over a live H run under CP alone. Both modules extend
\* FlightScalarRunWake, so RASpec and IdpSpec are theorems of one context
\* and no instanced temporal theorem is used.

THEOREM IdpIsRA == (IdpStart /\ IdpRef /\ IdpCase) => IDP
BY DEF IdpStart, IdpRef, IdpCase, IDP

THEOREM RASpecCP ==
  ASSUME CP
  PROVE  Spec => []RA
<1>1. Spec => [](IdpStart /\ IdpRef /\ IdpCase) BY IdpSpec
<1>2. [](IdpStart /\ IdpRef /\ IdpCase => IDP) BY IdpIsRA, PTL
<1>3. Spec /\ []IDP => []RA BY RASpec
<1>. QED BY <1>1, <1>2, <1>3, PTL
====
