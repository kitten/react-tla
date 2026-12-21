---- MODULE DOMListenersCaller ----
EXTENDS DOMListeners
VARIABLE position
CallerVars == <<vars, position>>
CallerInit == Init /\ position = 0
Advance ==
  /\ position < 3
  /\ CASE position = 0 -> Mount("root", "doc")
       [] position = 1 -> Mount("portal", "doc")
       [] position = 2 -> Attach("child", "scroll")
  /\ UNCHANGED remaining
  /\ position' = position + 1
CallerSpec == CallerInit /\ [][Advance]_CallerVars

\* @ref LLP 0306#b4
CallerReady ==
  position < 3 => ENABLED (Advance /\ position' = position + 1 /\ remaining' = 0 /\
    CASE position = 0 -> containers' = {"root"} /\ documents' = {"doc"}
      [] position = 1 -> containers' = {"root", "portal"} /\ documents' = {"doc"}
      [] OTHER -> TargetListener("child", "scroll") \in targets')

\* @ref LLP 0306#b4
CallerDocument == position = 3 =>
  /\ DocumentListener("doc") \in attached
  /\ repeated = {}
  /\ TargetListener("child", "scroll") \in attached
====
