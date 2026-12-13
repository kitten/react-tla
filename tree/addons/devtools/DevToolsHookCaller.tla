---- MODULE DevToolsHookCaller ----
EXTENDS DevToolsHook
RegisterFirst == Event("inject", 1, "", TRUE)
Mount == Event("commit", 1, "a", TRUE)
CallerNext ==
  /\ UNCHANGED left
  /\ CASE input.kind = "start" -> Receive(RegisterFirst)
       [] input.kind = "inject" -> Receive(Mount)
       [] OTHER -> FALSE
CallerSpec == Init /\ [][CallerNext]_vars

\* @ref LLP 0328#b4 @invariant INV-DEVTOOLSCALLER
CallerAvailability ==
  CASE input.kind \in {"start", "inject"} -> ENABLED CallerNext
    [] OTHER -> "a" \in dispatch.members
====
