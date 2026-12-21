---- MODULE RefsInduction ----
EXTENDS RefsContract

StateOK ==
  /\ InitialHandle \in Handles
  /\ "clear" \notin Instances
  /\ (currentInstance = "clear" \/ currentInstance \in Instances)
  /\ mode \in {"object", "callback", "imperative", "none"}
  /\ (currentInstance = "clear" => mode = "none")
  /\ (mode = "none" => held = "clear")
  /\ (mode \in {"object", "callback"} => held = currentInstance)
  /\ (mode = "imperative" => held \in Handles)
  /\ owed = IF mode \in {"callback", "imperative"} THEN 1 ELSE 0

THEOREM StartOK == InitialHandle \in Handles /\ "clear" \notin Instances /\ Init => StateOK
BY DEF Init, StateOK

THEOREM AttachOK == ASSUME StateOK, NEW i \in Instances, NEW m \in Modes, Attach(i,m)
                    PROVE StateOK'
BY DEF Attach, Modes, attached, StateOK

THEOREM DetachOK == (StateOK /\ Detach) => StateOK'
BY DEF StateOK, Detach, attached

THEOREM RetargetOK == ASSUME StateOK, NEW m \in HostModes, Retarget(m)
                      PROVE StateOK'
BY DEF StateOK, HostModes, Retarget, attached

THEOREM HandleOK == ASSUME StateOK, NEW h \in Handles, ReplaceHandle(h)
                    PROVE StateOK'
BY DEF StateOK, ReplaceHandle, attached

THEOREM Preserve == StateOK /\ [Next]_vars => StateOK'
BY AttachOK, DetachOK, RetargetOK, HandleOK DEF Next, vars, StateOK

THEOREM AlwaysPaired == StateOK => Paired /\ CleanupBeforeAttach /\ DetachedNotCurrent /\ AttachesWhileMounted
BY DEF StateOK, Paired, CleanupBeforeAttach, DetachedNotCurrent, AttachesWhileMounted, attached
====
