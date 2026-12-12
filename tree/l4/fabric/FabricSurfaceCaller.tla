---- MODULE FabricSurfaceCaller ----
EXTENDS FabricSurface
CONSTANT ExplorerBudget
VARIABLE probes
CallerVars == <<vars, probes>>
CallerInit == Init /\ probes = ExplorerBudget
CallerNext ==
  \/ Next /\ UNCHANGED probes
  \/ probes > 0 /\ probes' = probes - 1 /\ UNCHANGED vars
CallerSpec == CallerInit /\ [][CallerNext]_CallerVars

\* @ref LLP 0302#b3
CallerSnapshot == MountedSnapshot
====
