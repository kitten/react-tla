---- MODULE IdpLink ----
EXTENDS IdpClient

RAcc == INSTANCE RootAccount

\* The three conjuncts of IdpClient are RootAccount!IDP.
THEOREM IdpIsIDP == (IdpStart /\ IdpRef /\ IdpCase) => RAcc!IDP
BY DEF IdpStart, IdpRef, IdpCase, RAcc!IDP, RAcc!D!Ids, D!Ids, RAcc!Root, Root, RAcc!D!Root, D!Root

THEOREM IDPSpec ==
  ASSUME CP
  PROVE  Spec => []RAcc!IDP
<1>1. Spec => [](IdpStart /\ IdpRef /\ IdpCase) BY IdpSpec
<1>2. [](IdpStart /\ IdpRef /\ IdpCase => RAcc!IDP) BY IdpIsIDP, PTL
<1>. QED BY <1>1, <1>2, PTL
====
