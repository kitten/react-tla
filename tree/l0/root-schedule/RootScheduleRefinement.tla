---- MODULE RootScheduleRefinement ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea:
\* ReactFiberRootScheduler.js:304, 412, 483.
\* The bounded schedule implements the public contract. The step bound is
\* only a model limit. The task heap stays in ScheduleBoundary.
EXTENDS RootSchedule
C == INSTANCE RootScheduleContract

\* @ref LLP 0013#b5 @source DERIVED
RefinesScheduleContract == C!Init /\ [][C!ContractNext]_C!vars
====
