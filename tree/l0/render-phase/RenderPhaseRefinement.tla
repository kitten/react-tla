---- MODULE RenderPhaseRefinement ----
\* The bounded walk implements the public contract.
\* Lane selection and the task heap stay outside this module.
EXTENDS RenderPhase

CONSTANTS MaxSize, MaxAttempts

C == INSTANCE RenderPhaseContract WITH
  MaxSize <- MaxSize,
  MaxAttempts <- MaxAttempts,
  DeferredClasses <- {"d1", "d2"},
  span <- span,
  renderClass <- renderClass,
  yieldFlag <- yieldFlag,
  phase <- phase,
  begun <- begun,
  done <- done,
  attempt <- attempt,
  recorded <- recorded

(* @ref LLP 0014#b7 @source DERIVED *)
RefinesRenderContract ==
  C!Init /\ [][C!Next]_vars
====
