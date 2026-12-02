---- MODULE RenderPhaseContractChecked ----
EXTENDS RenderPhaseContract

CONSTANT MaxAttempts
ASSUME MaxAttempts \in Nat /\ MaxAttempts >= 1

\* TLC's exploration limit does not restrict a library's public walk actions.
CheckedAttemptSteps == attempt < MaxAttempts /\ AttemptSteps
CheckedNext == OtherSteps \/ CheckedAttemptSteps
CheckedSpec == Init /\ [][CheckedNext]_vars

(* @ref LLP 0014#b9 @source DERIVED *)
AttemptBoundIsExact ==
  /\ attempt <= MaxAttempts
  /\ (ENABLED AttemptSteps) =
       (phase \in {"idle", "unwound", "finished"} \/ Classes \ {renderClass} # {})
  /\ (ENABLED CheckedAttemptSteps) = (attempt < MaxAttempts /\ ENABLED AttemptSteps)
  /\ (ENABLED (CheckedNext /\ attempt' = attempt + 1)) =
       (attempt < MaxAttempts /\ ENABLED AttemptSteps)

(* @ref LLP 0014#b1 @source DERIVED *)
WholeTreeOrNothingChecked == WholeTreeOrNothing

(* @ref LLP 0014#b2 @source DERIVED *)
RecordedWalkIsCompleteChecked == RecordedWalkIsComplete

(* @ref LLP 0014#b3 @source COMMENTED *)
PausedWalkIsResumableChecked == PausedWalkIsResumable

(* @ref LLP 0014#b4 @source DERIVED *)
UnwoundRecordsNothingChecked == UnwoundRecordsNothing

(* @ref LLP 0014#b6 @source COMMENTED *)
SyncDoesNotYieldChecked == SyncDoesNotYield

(* @ref LLP 0014#b3 @source COMMENTED *)
ResumeKeepsWalk ==
  [][phase = "paused" /\ phase' = "open" /\ attempt' = attempt =>
      span' = span /\ renderClass' = renderClass /\ begun' = begun /\
      done' = done /\ recorded' = recorded]_vars

(* @ref LLP 0014#b5 @source DERIVED *)
RestartDropsTheWalk ==
  [][attempt' > attempt /\ phase' = "open" /\ (phase = "open" \/ phase = "paused") =>
      recorded' # attempt']_vars

(* @ref LLP 0014#b6 @source DERIVED *)
ClassIsAnInput ==
  [][renderClass' = renderClass \/ attempt' # attempt]_vars
====
