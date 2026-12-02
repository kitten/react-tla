---- MODULE EffectsRefinement ----
\* The one-component list implements EffectsContract. placed is the model's arranged flag.
EXTENDS Effects

CONSTANT MaxDep
C == INSTANCE EffectsContract WITH MaxDep <- MaxDep, placed <- arranged

\* @ref LLP 0016#b3 @source DERIVED
RefinesEffectsContract == C!Init /\ [][C!Next]_C!vars
====
